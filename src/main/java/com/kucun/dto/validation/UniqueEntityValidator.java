package com.kucun.dto.validation;

import java.lang.reflect.Field;
import java.util.HashMap;
import java.util.Map;

import javax.persistence.EntityManager;
import javax.persistence.FlushModeType;
import javax.persistence.Query;
import javax.validation.ConstraintValidator;
import javax.validation.ConstraintValidatorContext;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import com.kucun.entity.EntityBasis;

/**
 * 实体唯一性验证器
 * <p>
 * 用于验证实体字段的唯一性约束，支持单字段或多字段组合的唯一性验证。
 * 可以处理关联对象字段，并在更新操作时排除当前实体。
 * </p>
 * 
 * @author KuCun System
 * @version 1.0
 * @since 1.0
 */
public class UniqueEntityValidator implements ConstraintValidator<UniqueEntity, Object> {

    private static final Logger log = LoggerFactory.getLogger(UniqueEntityValidator.class);
    
    // 静态字段保存 EntityManager，由 Spring 配置类注入
    private static EntityManager entityManager;

    /**
     * 设置 EntityManager（由 Spring 配置类调用）
     */
    public static void setEntityManager(EntityManager em) {
        UniqueEntityValidator.entityManager = em;
    }

    /** 仓储名称 */
    private String repositoryName;
    
    /** 需要验证唯一性的字段名数组 */
    private String[] fields;

    /**
     * 初始化验证器
     * 
     * @param constraintAnnotation 唯一性约束注解
     */
    @Override
    public void initialize(UniqueEntity constraintAnnotation) {
        this.repositoryName = constraintAnnotation.repositoryName();
        this.fields = constraintAnnotation.fields();
    }

    /**
     * 验证实体的唯一性
     * 
     * @param entity 待验证的实体对象
     * @param context 验证上下文
     * @return true表示验证通过，false表示验证失败
     */
    @Override
    public boolean isValid(Object entity, ConstraintValidatorContext context) {
        if (entity == null) {
            return true;
        }

        if (entityManager == null) {
            throw new IllegalStateException("EntityManager is not injected into UniqueEntityValidator. " +
                    "Please configure it via ValidatorConfig.");
        }
        
        try {
            Class<?> entityClass = entity.getClass();
            Map<String, Object> fieldValues = new HashMap<>();
            
            // 收集字段值（处理关联对象）
            for (String fieldName : fields) {
                Field field = getField(entityClass, fieldName);
                field.setAccessible(true);
                Object value = field.get(entity);
                
                if (value instanceof EntityBasis) {
                    // 获取关联对象的ID
                    Field idField = getField(value.getClass(), "id");
                    idField.setAccessible(true);
                    fieldValues.put(fieldName, idField.get(value));
                } else {
                    fieldValues.put(fieldName, value);
                }
            }

            // 若所有唯一性字段均为 null，则跳过唯一校验（符合业务：全空不参与唯一性）
            boolean allNull = true;
            for (String fieldName : fields) {
                if (fieldValues.get(fieldName) != null) {
                    allNull = false;
                    break;
                }
            }
            if (allNull) {
                if (log.isDebugEnabled()) {
                    log.debug("Skip unique check: all unique fields are null for {}.", entityClass.getSimpleName());
                }
                return true;
            }
            
            // 构建JPQL查询
            StringBuilder jpql = new StringBuilder("SELECT COUNT(e) FROM ")
                    .append(entityClass.getSimpleName()).append(" e WHERE ");
            
            int index = 0;
            for (String fieldName : fields) {
                if (fieldValues.get(fieldName) == null) {
                    jpql.append("e.").append(fieldName).append(" IS NULL");
                } else {
                    jpql.append("e.").append(fieldName);
                    
                    // 处理关联字段的特殊情况
                    if (isAssociationField(entityClass, fieldName)) {
                        jpql.append(".id = :").append(fieldName);
                    } else {
                        jpql.append(" = :").append(fieldName);
                    }
                }
                
                if (++index < fields.length) {
                    jpql.append(" AND ");
                }
            }
            
            // 若存在逻辑删除标识，排除已删除数据
            boolean hasDeleted = false;
            try {
                getField(entityClass, "deleted");
                hasDeleted = true;
            } catch (NoSuchFieldException ignore) {
                // 无 deleted 字段则忽略
            }
            if (hasDeleted) {
                jpql.append(" AND e.deleted = false");
            }

            // 排除自身（更新操作）
            Field idField = getField(entityClass, "id");
            idField.setAccessible(true);
            Object idValue = idField.get(entity);
            
            if (idValue != null) {
                jpql.append(" AND e.id <> :id");
            }
            
            // 执行查询
            // 临时设置FlushMode为COMMIT以防止自动刷新
            FlushModeType originalFlushMode = entityManager.getFlushMode();
            entityManager.setFlushMode(FlushModeType.COMMIT);
            
            try {
                Query query = entityManager.createQuery(jpql.toString());
                
                for (String fieldName : fields) {
                    if (fieldValues.get(fieldName) != null) {
                        query.setParameter(fieldName, fieldValues.get(fieldName));
                    }
                }
                
                if (idValue != null) {
                    query.setParameter("id", idValue);
                }

                if (log.isDebugEnabled()) {
                    log.debug("Unique check on {} id={} fields={} values={} jpql={}",
                            entityClass.getSimpleName(),
                            idValue,
                            String.join(",", fields),
                            fieldValues,
                            jpql.toString());
                }
                
                Long count = (Long) query.getSingleResult();

                if (log.isDebugEnabled()) {
                    log.debug("Unique check result: count={}", count);
                }
                return count == 0;
            } finally {
                // 恢复原来的FlushMode
                entityManager.setFlushMode(originalFlushMode);
            }
            
        } catch (Exception e) {
            log.error("Error validating entity uniqueness", e);
            return false;
        }
    }

    /**
     * 检查字段是否是关联字段
     * 
     * @param entityClass 实体类
     * @param fieldName 字段名
     * @return true表示是关联字段，false表示不是
     * @throws NoSuchFieldException 当字段不存在时抛出
     */
    private boolean isAssociationField(Class<?> entityClass, String fieldName) 
            throws NoSuchFieldException {
        Field field = getField(entityClass, fieldName);
        return EntityBasis.class.isAssignableFrom(field.getType());
    }

    /**
     * 递归获取字段（包括父类）
     * 
     * @param clazz 类对象
     * @param fieldName 字段名
     * @return 字段对象
     * @throws NoSuchFieldException 当字段不存在时抛出
     */
    private Field getField(Class<?> clazz, String fieldName) 
            throws NoSuchFieldException {
        try {
            return clazz.getDeclaredField(fieldName);
        } catch (NoSuchFieldException e) {
            Class<?> superClass = clazz.getSuperclass();
            if (superClass == null) {
                throw e;
            }
            return getField(superClass, fieldName);
        }
    }
}