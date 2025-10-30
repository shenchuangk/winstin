package com.kucun.Service;

import java.io.Serializable;
import java.lang.reflect.Field;
import java.util.*;
import java.util.stream.Collectors;

import javax.persistence.EntityNotFoundException;
import javax.transaction.Transactional;
import javax.validation.Valid;

import org.springframework.beans.factory.annotation.Autowired;

import org.springframework.data.domain.Example;
import org.springframework.data.domain.ExampleMatcher;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Service;

import com.kucun.entity.*;
import com.kucun.repository.*;

/**
* 
* 
* 
*/
@Service
public class AppService {
    
    // 自动注入所有依赖
    @Autowired private KucunRepository kucunRepository;
    @Autowired private DynamicRepositoryService repositoryService;
    @Autowired private EntityDependencyService dependencyService;
    @Autowired private SoftDeleteService softDeleteService;

    /**
	     * 获取所有实体类型的数据
	     * @return 包含所有实体数据的Map
	     * 
	* 
	*/
	    public Information getAllData() {
	        Map<String, Object> response = new HashMap<>();
	        // 调试：打印已注册的实体名称与数量
	        try {
	            java.util.Set<String> names = repositoryService.getRegisteredEntityNames();

	        } catch (Exception ignore) {}
	        repositoryService.getRepositoryNameMap().forEach((key, repo) -> {
	            List<?> list = repo.findAll();
	            response.put(key + "s", list);
	        });
	        // 调试：打印最终返回的键集合与非空实体键
	        try {
	            java.util.Set<String> keys = response.keySet();
	            java.util.List<String> nonEmpty = new java.util.ArrayList<>();
	            for (String k : keys) {
	                Object v = response.get(k);
	                if (v instanceof java.util.Collection && !((java.util.Collection<?>) v).isEmpty()) {
	                    nonEmpty.add(k);
	                }
	            }

	        } catch (Exception ignore) {}
	        return Information.NewSuccess(response);
	    }

    // ====================== 批量实体查询接口 ======================
    
    /**
     * 批量查询实体数据
     * @param entityRequests 实体请求数组，每个元素包含entityType和id
     * @return 按实体类型分组的实体数据
     */
    public Information batchQueryEntities(List<Map<String, Object>> entityRequests) {
        try {
            // 按实体类型分组存储结果
            Map<String, List<Object>> resultsByType = new HashMap<>();
            
            // 处理每个实体请求
            for (Map<String, Object> request : entityRequests) {
                if (!request.containsKey("entityType") || !request.containsKey("id")) {
                    continue; // 跳过无效请求
                }
                
                String entityType = (String) request.get("entityType");
                String normalizedType = entityType.toLowerCase();
                Integer id = ((Number) request.get("id")).intValue();
                
                // 获取实体数据
                try {
                    CustomRepository<?, Integer> repo = repositoryService.getJpaRepository(normalizedType);
                    if (repo==null) {
                        continue;
                    }
                    Object entity = repo.findById(id).orElse(null);
                    
                    if (entity != null) {
                        // 将实体添加到对应类型的列表中
                        resultsByType.computeIfAbsent(normalizedType + "s", k -> new ArrayList<>())
                                    .add(entity);
                    }
                } catch (Exception e) {
                    // 记录错误但继续处理其他请求
                }
            }
            
            return Information.NewSuccess(resultsByType);
        } catch (Exception e) {
            return Information.NewFail("批量查询失败: " + e.getMessage());
        }
    }
	    
	    
	    /**
	     * 获取自指定时间以来的所有更新
	     * @param since 时间戳
	     * @return 按实体类型分组的更新数据
	     */
	    public Information getUpdatesSince(Date since) {
	        Map<String, List<?>> updates = new HashMap<>();
	        Map<String, CustomRepository<?, ?>> repoMap = repositoryService.getRepositoryNameMap();
	        
	        repoMap.forEach((entityName, repo) -> {
	            // 使用反射查询大于指定时间的记录
	            List<?> results = repositoryService.findUpdatedSince(entityName, since);
	            if (!results.isEmpty()) {
	                updates.put(entityName+'s', results);
	            }
	        });
	        
	        return Information.NewSuccess(updates);
	    }


	/**
	     * 获取指定实体类型的所有数据
	     * @param entityName 实体名称
	     * @return 实体数据列表
	     * 
	* 
	*/
	    public Information getEntityData(String entityName) {
	        CustomRepository<?, ?> repo = repositoryService.getJpaRepository(entityName);
	        return Information.NewSuccess(repo.findAll());
	    }

	    /**
	     * 获取指定实体类型自指定时间以来的更新
	     * @param entityName 实体名称
	     * @param since 时间戳
	     * @return 指定实体类型的更新数据
	     */
	    public Information getEntityUpdatesSince(String entityName, Date since) {
	        try {
	            // 使用反射查询大于指定时间的记录
	            List<?> results = repositoryService.findUpdatedSince(entityName, since);
	            return Information.NewSuccess(results);
	        } catch (Exception e) {
	            return Information.NewFail("获取" + entityName + "更新数据失败: " + e.getMessage());
	        }
	    }

	/**
	     * 添加新实体
	     * @param entity 要添加的实体对象
	     * @return 添加结果
	     * 
	* 
	*/
	    public Information addEntity(@Valid Object entity) {
	        try {
	            // 处理关联字段
	            handleAssociations(entity);

	            // 获取对应的Repository并保存
	            CustomRepository<Object, Serializable> repo = 
	                (CustomRepository<Object, Serializable>) repositoryService.getJpaRepository(entity.getClass());
	            //System.out.println(Information.NewSuccess(entity).DataJson());
	            if(entity instanceof User) {
	            	if(((User) entity).getPass()!=null) {
	            		String psass=((User) entity).getPass();
	            		((User) entity).setPass(PasswordService.hashPassword(psass));
	            	}
	            }
	            
	            
	            Object savedEntity = repo.save(entity);

	            // 如果是板材，初始化库存
	            if (savedEntity instanceof Bancai) {
	                initializeKucunForBancai((Bancai) savedEntity);
	            }
	       
	            return Information.NewSuccess(savedEntity);
	        } catch (Exception ex) {
	            return Information.Newfail(500, "创建失败: " + ex.getMessage(), null);
	        }
	    }

	/**
	     * 更新实体
	     * @param entity 包含ID的实体对象
	     * @return 更新结果
	     * 
	* 
	*/
	    public Information updateEntity(Object entity) {
	        if (entity == null) {
	            return Information.Newfail(403, "参数为空", null);
	        }
	          // 获取ID字段
	            Field idField=null;
				try {
					idField = getIdField(entity);
				} catch (SecurityException e) {
					// TODO Auto-generated catch block
				}
	        try {
	          
	            idField.setAccessible(true);
	            Object idValue = idField.get(entity);
	            
	            if (idValue == null) {
	                return Information.Newfail(403, "ID为空", null);
	            }
	            
	            // 获取Repository和现有实体
	            CustomRepository<Object, Serializable> repo = 
	                (CustomRepository<Object, Serializable>) repositoryService.getJpaRepository(entity.getClass());
	            Object existingEntity = repo.findById((Serializable) idValue)
	                                      .orElseThrow(() -> new RuntimeException("实体不存在"));
	            if(entity instanceof User) {
	            	if(((User) entity).getPass()!=null) {
	            		String psass=((User) entity).getPass();
	            		((User) entity).setPass(PasswordService.hashPassword(psass));
	            	}
	            }
	            // 复制非空属性并保存
	            copyNonNullProperties(entity, existingEntity);
	            return Information.NewSuccess(repo.save(existingEntity));
	        } catch (Exception ex) {
	        	ex.fillInStackTrace();
	            return Information.Newfail(500, "更新失败: " + ex.getMessage(), null);
	        }
	    }

	/**
     * 删除实体（软删除）
     * @param entity 要删除的实体
     * @return 删除结果
     */
    public Information deleteEntity(EntityBasis entity) {
        if (entity == null) {
            return Information.NewFail("删除对象不能为空");
        }
        
        try {
            String entityName = entity.getClass().getSimpleName().toLowerCase();
            
            // 特殊处理板材删除
            if (entity instanceof Bancai) {
                return handleBancaiDeletion((Bancai) entity, entityName);
            }
            
            // 检查依赖关系
            if (dependencyService.hasDependencies(entity.getClass(), entity.getId())) {
                return Information.NewFail("该记录已被引用，无法删除");
            }
            
            // 使用统一的软删除服务
            boolean success = softDeleteService.softDelete(entityName, entity.getId());
            
            if (success) {
                return Information.NewSuccess("删除成功");
            } else {
                return Information.NewFail("删除失败，实体可能不存在或已删除");
            }
            
        } catch (Exception e) {
            return Information.NewFail("删除错误: " + e.getMessage());
        }
    }

    /**
     * 批量删除实体（软删除）
     * @param entityName 实体名称
     * @param ids 实体ID列表
     * @return 删除结果
     */
    public Information batchDeleteEntities(String entityName, List<Integer> ids) {
        if (ids == null || ids.isEmpty()) {
            return Information.NewFail("删除ID列表不能为空");
        }
        
        try {
            // 检查依赖关系
            for (Integer id : ids) {
                Class<?> entityClass = repositoryService.getEntityClass(entityName);
                if (entityClass != null && dependencyService.hasDependencies(entityClass, id)) {
                    return Information.NewFail("ID为 " + id + " 的记录已被引用，无法删除");
                }
            }
            
            // 使用统一的软删除服务
            int deletedCount = softDeleteService.batchSoftDelete(entityName, ids);
            
            return Information.NewSuccess("成功删除 " + deletedCount + " 条记录");
            
        } catch (Exception e) {
            return Information.NewFail("批量删除错误: " + e.getMessage());
        }
    }

    /**
     * 恢复软删除的实体
     * @param entityName 实体名称
     * @param id 实体ID
     * @return 恢复结果
     */
    public Information restoreEntity(String entityName, Integer id) {
        try {
            boolean success = softDeleteService.restore(entityName, id);
            
            if (success) {
                return Information.NewSuccess("恢复成功");
            } else {
                return Information.NewFail("恢复失败，实体可能不存在或未删除");
            }
            
        } catch (Exception e) {
            return Information.NewFail("恢复错误: " + e.getMessage());
        }
    }

    /**
     * 获取已删除的实体列表
     * @param entityName 实体名称
     * @return 已删除的实体列表
     */
    public Information getDeletedEntities(String entityName) {
        try {
            List<?> deletedEntities = softDeleteService.findAllDeleted(entityName);
            return Information.NewSuccess(deletedEntities);
        } catch (Exception e) {
            return Information.NewFail("查询已删除实体错误: " + e.getMessage());
        }
    }

    /**
     * 获取实体统计信息
     * @param entityName 实体名称
     * @return 统计信息
     */
    public Information getEntityStatistics(String entityName) {
        try {
            SoftDeleteService.EntityStatistics stats = softDeleteService.getStatistics(entityName);
            return Information.NewSuccess(stats);
        } catch (Exception e) {
            return Information.NewFail("获取统计信息错误: " + e.getMessage());
        }
    }

    // ==================== 私有辅助方法 ====================

    /**
     * 处理板材删除的特殊逻辑
     */
    private Information handleBancaiDeletion(Bancai bancai, String entityName) {
        try {
            // 检查库存是否为零
            Kucun kucun = kucunRepository.findByBancai(bancai);
            if (kucun != null && kucun.getShuliang() > 0) {
                return Information.NewFail("库存不为零，无法删除");
            }
            
            // 先软删除关联的库存记录
            if (kucun != null) {
                boolean kucunDeleted = softDeleteService.softDelete("kucun", kucun.getId());
                if (!kucunDeleted) {
                    return Information.NewFail("删除关联库存失败");
                }
            }
            
            // 再软删除板材
            boolean bancaiDeleted = softDeleteService.softDelete(entityName, bancai.getId());
            if (bancaiDeleted) {
                return Information.NewSuccess("删除成功");
            } else {
                return Information.NewFail("删除板材失败");
            }
            
        } catch (Exception e) {
            return Information.NewFail("删除板材错误: " + e.getMessage());
        }
    }/**
     * 动态查询实体
     * @param entity 包含查询条件的实体对象
     * @return 查询结果
     */
    public <T extends EntityBasis> Information queryEntity(T entity) {
        if (entity == null) {
            return Information.NewFail("查询参数不能为空");
        }
        try {
            CustomRepository<T, ?> repo = (CustomRepository<T, ?>) repositoryService.getJpaRepository(entity.getClass());
	           
	            // 创建基础查询条件
	            ExampleMatcher matcher = ExampleMatcher.matching()
	                .withIgnoreNullValues()
	                .withStringMatcher(ExampleMatcher.StringMatcher.CONTAINING);
	             if(entity.getDeleted()==null) {
	            // 添加软删除过滤条件
	            if (entity instanceof EntityBasis) {
	                // 动态设置deleted=false条件
	                Field deletedField = EntityBasis.class.getDeclaredField("deleted");
	                deletedField.setAccessible(true);
	                deletedField.set(entity, false);
	            }
	        }
            Example<T> example = Example.of(entity, matcher);
            return Information.NewSuccess(repo.findAll(example));
        } catch (Exception e) {
            return Information.NewFail("查询失败: " + e.getMessage());
        }
    }


    // ====================== 私有辅助方法 ======================
    
    /**
     * 为板材初始化库存
     * @param bancai 板材对象
     */
    private void initializeKucunForBancai(Bancai bancai) throws Exception {
        Kucun kucun = new Kucun(null, bancai, 0);
        bancai.setKucun(kucunRepository.save(kucun));
    }

    /**
     * 处理实体关联关系
     * @param entity 要处理的实体
     */
    private void handleAssociations(Object entity) throws Exception {
        for (Field field : entity.getClass().getDeclaredFields()) {
            field.setAccessible(true);
            Object value = field.get(entity);
            if (value == null) continue;

            // 处理 JPA 实体关联
            if (value instanceof EntityBasis) {
                EntityBasis associated = (EntityBasis) value;
                @SuppressWarnings("unchecked")
                CustomRepository<Object, Integer> repo = 
                    (CustomRepository<Object, Integer>) repositoryService.getJpaRepository(associated.getClass().getSimpleName().toLowerCase());
                
                // 只处理已存在实体（不创建新关联）
                if (associated.getId() != null) {
                    Object managedEntity = repo.findById(associated.getId())
                        .orElseThrow(() -> new Exception("关联实体不存在"));
                    field.set(entity, managedEntity);
                }
            } 
            // 处理集合关联
            else if (value instanceof Collection) {
                List<Object> managedEntities = new ArrayList<>();
                for (Object item : (Collection<?>) value) {
                    if (item instanceof EntityBasis) {
                        EntityBasis eb = (EntityBasis) item;
                        CustomRepository<Object, Integer> repo = 
                            (CustomRepository<Object, Integer>) repositoryService.getJpaRepository(eb.getClass().getSimpleName().toLowerCase());
                        
                        if (eb.getId() != null) {
                            managedEntities.add(repo.findById(eb.getId())
                                .orElseThrow(() -> new Exception("关联实体不存在")));
                        }
                    }
                }
                if (!managedEntities.isEmpty()) {
                    field.set(entity, managedEntities);
                }
            }
        }
    }


    /**
     * 复制非空属性
     * @param source 源对象
     * @param target 目标对象
     */
    private void copyNonNullProperties(Object source, Object target) throws IllegalAccessException {
        for (Field field : source.getClass().getDeclaredFields()) {
            field.setAccessible(true);
            Object value = field.get(source);
            
            // 跳过关联字段和ID字段
            if (value != null && 
                !(value instanceof EntityBasis) && 
                !(value instanceof Collection) &&
                !field.getName().equals("id")) {
                
                try {
                    Field targetField = target.getClass().getDeclaredField(field.getName()); 
                    targetField.setAccessible(true);
                    targetField.set(target, value);
                } catch (NoSuchFieldException ignored) {}
            }
        }
    }
   /* 
    * 获取实体类的id字段（支持父类查找）
    * @param entity 实体对象
    * @return Field对象或null
    */
   public static Field getIdField(Object entity) {
       if (entity == null) {
           return null;
       }
       
       Class<?> clazz = entity.getClass();
       
       // 递归查找类及其父类的id字段
       while (clazz != null && clazz != Object.class) {
           try {
               Field idField = clazz.getDeclaredField("id");
               idField.setAccessible(true);
               return idField;
           } catch (NoSuchFieldException e) {
               // 继续向上查找父类
               clazz = clazz.getSuperclass();
           } catch (SecurityException e) {
               e.printStackTrace();
               return null;
           }
       }
       
       return null;
   }
   
   // ====================== 专用方法处理 Dingdan_bancai ======================
   @Transactional
   public Information handleDingdan_bancaiOperation(
       Dingdan_bancai entity, 
       String operation
   ) {
       try {
           // 获取对应的Repository
           CustomRepository<Object, Integer> repo = 
               (CustomRepository<Object, Integer>) repositoryService.getJpaRepository("dingdan_bancai");
           
           switch (operation) {
               case "add":
                   Dingdan_bancai savedEntity = (Dingdan_bancai) repo.save(entity);
                   updateKucunAndCreateJinhuo(savedEntity, savedEntity.getShuliang());
                   return Information.NewSuccess(savedEntity);
                   
               case "update":
                   // 先获取现有实体以计算差异
                   Dingdan_bancai existing = (Dingdan_bancai) repo.findById(entity.getId())
                       .orElseThrow(() -> new EntityNotFoundException("实体不存在"));
                   
                   int quantityDifference = entity.getShuliang() - existing.getShuliang();
                   Dingdan_bancai updatedEntity = (Dingdan_bancai) repo.save(entity);
                   
                   if (quantityDifference != 0) {
                       updateKucunAndCreateJinhuo(updatedEntity, quantityDifference);
                   }
                   return Information.NewSuccess(updatedEntity);
                   
               default:
                   return Information.NewFail("不支持的操作类型: " + operation);
           }
       } catch (Exception ex) {
           return Information.NewFail(operation + "操作失败: " + ex.getMessage());
       }
   }

   // 更新库存并创建进货记录
   private void updateKucunAndCreateJinhuo(Dingdan_bancai db, int quantityChange) {
       // 1. 更新库存
       Bancai bancai = db.getBancai();
       Kucun kucun = kucunRepository.findByBancai(bancai);
       
       if (kucun == null) {
           kucun = new Kucun(null, bancai, 0);
       }
       
       kucun.setShuliang(kucun.getShuliang() + quantityChange);
       kucunRepository.save(kucun);
       
       // 2. 创建进货记录
       Jinhuo jinhuo = new Jinhuo();
       jinhuo.setDingdan_bancai(db);
       jinhuo.setShuliang(quantityChange);
       jinhuo.setDate(new Date());
       // 使用临时字段设置用户
       if (db.getCurrentUserId() != null) {
           User user = new User();
           user.setId(db.getCurrentUserId());
           jinhuo.setUser(user);
       }
       ((JinhuoRepository)repositoryService.getJpaRepository(jinhuo.getClass())).save( jinhuo);
   }
   
   // ... existing code ...
    /**
     * 保存所有实体类型的数据
     * @param allData 包含所有实体数据的Map，key为实体类型名+"s"，value为实体列表
     * @return 保存结果
     */
    @Transactional
    public Information saveAllData(Map<String, List<?>> allData) {
            Map<String, Object> response = new HashMap<>();
    
    allData.forEach((key, entities) -> {
        String entityName = key.endsWith("s") ? key.substring(0, key.length() - 1) : key;
      
            // 获取实体类类型
            Class<?> entityClass = repositoryService.getEntityClass(entityName);
            
            if (entityClass != null) {
                // 类型安全转换
                List<?> convertedList = entities.stream()
                    .filter(entityClass::isInstance)
                    .map(entityClass::cast)
                    .collect(Collectors.toList());
                
                // 保存实体
                List<?> savedEntities = repositoryService.saveEntities(
                    entityName, 
                    convertedList
                );
                response.put(key, savedEntities);
            } else {
                response.put(key + "_error", "实体类型未注册");
            }
      
    });
    
    return Information.NewSuccess(response);
    }
// ... existing code ...
 
}
