package com.kucun.Service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.ApplicationContext;
import org.springframework.core.ResolvableType;
import org.springframework.aop.support.AopUtils;
import org.springframework.core.GenericTypeResolver;
import org.springframework.stereotype.Service;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import com.kucun.repository.CustomRepository;

import javax.annotation.PostConstruct;

import java.util.Collections;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;



@Service
public class DynamicRepositoryService {

    private static final Logger logger = LoggerFactory.getLogger(DynamicRepositoryService.class);

    @Autowired
    private ApplicationContext applicationContext;
    
    // 使用线程安全的ConcurrentHashMap
    private static final Map<String, CustomRepository<?, Integer>> repositoryMap = new ConcurrentHashMap<>();
    private static final Map<Class<?>, CustomRepository<?,Integer>> classRepositoryMap = new ConcurrentHashMap<>();
    private static final Map<String, Class<?>> stringClassMap = new ConcurrentHashMap<>();

    @PostConstruct
    public void init() {
        try {
            logger.info("开始初始化动态Repository服务...");
            
            // 检查是否已经初始化过
            if (!repositoryMap.isEmpty()) {
                logger.warn("动态Repository服务已经初始化过，当前注册了 {} 个Repository，跳过本次初始化", repositoryMap.size());
                return;
            }
            
            // 获取所有CustomRepository类型的Bean
            Map<String, CustomRepository> repositories = 
                applicationContext.getBeansOfType(CustomRepository.class);
            
            logger.info("发现 {} 个CustomRepository实例，具体包括: {}", 
                       repositories.size(), repositories.keySet());
            
            repositories.forEach((beanName, repo) -> {
                try {
                    logger.info("处理Repository: {}, 类型: {}", beanName, repo.getClass().getName());
                    
                    Class<?> entityClass = resolveEntityClass(repo);
                    if (entityClass != null) {
                        String simpleName = entityClass.getSimpleName().toLowerCase();
                        repositoryMap.put(simpleName, repo);
                        classRepositoryMap.put(entityClass, repo);
                        stringClassMap.put(simpleName, entityClass);
                        
                        logger.info("成功注册Repository: {} -> {} ({}->{})", 
                                   beanName, simpleName, entityClass.getSimpleName(), entityClass.getName());
                    } else {
                        logger.warn("无法解析Repository {} 的实体类型", beanName);
                    }
                } catch (Exception e) {
                    logger.error("注册Repository {} 时发生错误: {}", beanName, e.getMessage(), e);
                }
            });
            
            logger.info("动态Repository服务初始化完成，共注册 {} 个Repository", repositoryMap.size());
            logger.info("已注册的实体名称: {}", repositoryMap.keySet());
            logger.info("已注册的实体类: {}", classRepositoryMap.keySet().stream()
                       .map(Class::getSimpleName).collect(java.util.stream.Collectors.toList()));
        } catch (Exception e) {
            logger.error("初始化动态Repository服务失败: {}", e.getMessage(), e);
            throw new RuntimeException("动态Repository服务初始化失败", e);
        }
    }

    // 解析实体类（兼容 JDK/CGLIB 代理）
    private Class<?> resolveEntityClass(CustomRepository<?, ?> repository) {
        try {
            // 1) 优先从 AOP 目标类解析
            Class<?> targetClass = AopUtils.getTargetClass(repository);
            if (targetClass != null) {
                ResolvableType rt = ResolvableType.forClass(targetClass).as(CustomRepository.class);
                Class<?> resolved = rt.getGeneric(0).resolve();
                if (resolved != null) return resolved;
            }

            // 2) 直接在代理类上解析
            ResolvableType repoType = ResolvableType.forClass(repository.getClass()).as(CustomRepository.class);
            Class<?> resolved2 = repoType.getGeneric(0).resolve();
            if (resolved2 != null) return resolved2;

            // 3) 遍历接口解析
            for (Class<?> iface : repository.getClass().getInterfaces()) {
                ResolvableType it = ResolvableType.forClass(iface).as(CustomRepository.class);
                Class<?> resolved3 = it.getGeneric(0).resolve();
                if (resolved3 != null) return resolved3;
            }

            // 4) 使用泛型解析器兜底
            Class<?> resolved4 = GenericTypeResolver.resolveTypeArgument(repository.getClass(), CustomRepository.class);
            if (resolved4 != null) return resolved4;
        } catch (Exception e) {
            logger.warn("解析Repository实体类型失败: {}", e.getMessage());
        }
        return null;
    }

    /**
     * 根据实体名称获取Repository
     * @param entityName 实体名称
     * @return CustomRepository实例
     * @throws IllegalArgumentException 如果未找到对应的Repository
     */
    public CustomRepository<?, Integer> getJpaRepository(String entityName) {
        if (entityName == null || entityName.trim().isEmpty()) {
            throw new IllegalArgumentException("实体名称不能为空");
        }
        
        CustomRepository<?, Integer> repo = repositoryMap.get(entityName.toLowerCase());
        if (repo == null) {
            logger.error("未找到实体 {} 对应的Repository，可用的实体: {}", 
                        entityName, repositoryMap.keySet());
            throw new IllegalArgumentException("未找到实体 " + entityName + " 对应的Repository");
        }
        return repo;
    }

    /**
     * 安全获取Repository，返回Optional
     * @param entityName 实体名称
     * @return Optional<CustomRepository>
     */
    public Optional<CustomRepository<?, ?>> getRepositorySafely(String entityName) {
        if (entityName == null || entityName.trim().isEmpty()) {
            return Optional.empty();
        }
        return Optional.ofNullable(repositoryMap.get(entityName.toLowerCase()));
    }

    /**
     * 根据实体名称获取实体类
     * @param entityName 实体名称
     * @return 实体类，如果不存在返回null
     */
    public Class<?> getEntityClass(String entityName) {
        if (entityName == null || entityName.trim().isEmpty()) {
            return null;
        }
        return stringClassMap.get(entityName.toLowerCase());
    }

    /**
     * 根据实体类获取Repository
     * @param entityClass 实体类
     * @return CustomRepository实例
     * @throws IllegalArgumentException 如果未找到对应的Repository
     */
    @SuppressWarnings("unchecked")
    public <T> CustomRepository<T, ?> getJpaRepository(Class<T> entityClass) {
        if (entityClass == null) {
            throw new IllegalArgumentException("实体类不能为null");
        }
        
        CustomRepository<T, ?> repo = (CustomRepository<T, ?>) classRepositoryMap.get(entityClass);
        if (repo == null) {
            logger.error("未找到实体类 {} 对应的Repository，可用的实体类: {}", 
                        entityClass.getName(), classRepositoryMap.keySet());
            throw new IllegalArgumentException("未找到实体类 " + entityClass.getName() + " 对应的Repository");
        }
        return repo;
    }

    /**
     * 安全获取Repository，返回Optional
     * @param entityClass 实体类
     * @return Optional<CustomRepository>
     */
    @SuppressWarnings("unchecked")
    public <T> Optional<CustomRepository<T, ?>> getRepositorySafely(Class<T> entityClass) {
        if (entityClass == null) {
            return Optional.empty();
        }
        return Optional.ofNullable((CustomRepository<T, ?>) classRepositoryMap.get(entityClass));
    }
    /**
     * 批量保存实体
     * @param entityName 实体名称
     * @param entities 实体列表
     * @return 保存后的实体列表
     * @throws IllegalArgumentException 如果参数无效或Repository不存在
     */
    @SuppressWarnings("unchecked")
    public <T> List<T> saveEntities(String entityName, List<T> entities) {
        if (entityName == null || entityName.trim().isEmpty()) {
            throw new IllegalArgumentException("实体名称不能为空");
        }
        if (entities == null || entities.isEmpty()) {
            logger.warn("尝试保存空的实体列表: {}", entityName);
            return Collections.emptyList();
        }
        
        try {
            CustomRepository<T, ?> repo = (CustomRepository<T, ?>) repositoryMap.get(entityName.toLowerCase());
            if (repo == null) {
                throw new IllegalArgumentException("未找到实体 " + entityName + " 对应的Repository");
            }
            
            logger.debug("批量保存 {} 个 {} 实体", entities.size(), entityName);
            List<T> savedEntities = repo.saveAll(entities);
            logger.debug("成功保存 {} 个 {} 实体", savedEntities.size(), entityName);
            
            return savedEntities;
        } catch (Exception e) {
            logger.error("批量保存实体 {} 时发生错误: {}", entityName, e.getMessage(), e);
            throw new RuntimeException("批量保存实体失败: " + e.getMessage(), e);
        }
    }

    /**
     * 获取Repository名称映射
     * @return 不可修改的Repository映射
     */
    public Map<String, CustomRepository<?, ?>> getRepositoryNameMap() {
        return Collections.unmodifiableMap(repositoryMap);
    }

    /**
     * 查找指定时间后更新的实体
     * @param entityName 实体名称
     * @param since 指定时间
     * @return 更新的实体列表
     */
    public List<?> findUpdatedSince(String entityName, Date since) {
        if (entityName == null || entityName.trim().isEmpty()) {
            logger.warn("实体名称为空，返回空列表");
            return Collections.emptyList();
        }
        if (since == null) {
            logger.warn("时间参数为null，返回空列表");
            return Collections.emptyList();
        }
        
        try {
            CustomRepository<?, ?> repo = repositoryMap.get(entityName.toLowerCase());
            if (repo == null) {
                logger.warn("未找到实体 {} 对应的Repository，返回空列表", entityName);
                return Collections.emptyList();
            }
            
            List<?> results = repo.findByLastUpdatedAfter(since);
            logger.debug("找到 {} 个在 {} 之后更新的 {} 实体", results.size(), since, entityName);
            
            return results;
        } catch (Exception e) {
            logger.error("查询实体 {} 更新记录时发生错误: {}", entityName, e.getMessage(), e);
            return Collections.emptyList();
        }
    }

    /**
     * 查找指定时间后的所有变更（包括更新和删除）
     * @param entityName 实体名称
     * @param since 指定时间
     * @return 变更记录列表
     */
    public List<?> findChangesSince(String entityName, Date since) {
        if (entityName == null || entityName.trim().isEmpty()) {
            logger.warn("实体名称为空，返回空列表");
            return Collections.emptyList();
        }
        if (since == null) {
            logger.warn("时间参数为null，返回空列表");
            return Collections.emptyList();
        }
        
        try {
            CustomRepository<?, ?> repo = repositoryMap.get(entityName.toLowerCase());
            if (repo == null) {
                logger.warn("未找到实体 {} 对应的Repository，返回空列表", entityName);
                return Collections.emptyList();
            }
            
            List<?> results = repo.findChangesSince(since);
            logger.debug("找到 {} 个在 {} 之后变更的 {} 实体", results.size(), since, entityName);
            
            return results;
        } catch (Exception e) {
            logger.error("查询实体 {} 变更记录时发生错误: {}", entityName, e.getMessage(), e);
            return Collections.emptyList();
        }
    }

    /**
     * 获取所有注册的实体名称
     * @return 实体名称集合
     */
    public java.util.Set<String> getRegisteredEntityNames() {
        return Collections.unmodifiableSet(repositoryMap.keySet());
    }

    /**
     * 获取所有注册的实体类
     * @return 实体类集合
     */
    public java.util.Set<Class<?>> getRegisteredEntityClasses() {
        return Collections.unmodifiableSet(classRepositoryMap.keySet());
    }

    /**
     * 检查实体是否已注册
     * @param entityName 实体名称
     * @return 是否已注册
     */
    public boolean isEntityRegistered(String entityName) {
        if (entityName == null || entityName.trim().isEmpty()) {
            return false;
        }
        return repositoryMap.containsKey(entityName.toLowerCase());
    }

    /**
     * 检查实体类是否已注册
     * @param entityClass 实体类
     * @return 是否已注册
     */
    public boolean isEntityClassRegistered(Class<?> entityClass) {
        if (entityClass == null) {
            return false;
        }
        return classRepositoryMap.containsKey(entityClass);
    }

    /**
     * 获取注册的Repository数量
     * @return Repository数量
     */
    public int getRepositoryCount() {
        return repositoryMap.size();
    }

    // Getter 方法保持兼容性
    /**
     * 获取实体名称到实体类的映射
     * @return 不可修改的映射
     */
    public Map<String, Class<?>> getStringClassMap() {
        return Collections.unmodifiableMap(stringClassMap);
    }

    /**
     * 获取实体类到Repository的映射
     * @return 不可修改的映射
     */
    public Map<Class<?>, CustomRepository<?, ?>> getClassRepositoryMap() {
        return Collections.unmodifiableMap(classRepositoryMap);
    }

    /**
     * 软删除实体（推荐使用SoftDeleteService）
     * @param entityName 实体名称
     * @param id 实体ID
     * @return 是否删除成功
     * @deprecated 推荐使用 SoftDeleteService.softDelete()
     */
    @Deprecated
    public boolean softDeleteEntity(String entityName, Integer id) {
        try {
            CustomRepository<?, ?> repo = getJpaRepository(entityName);
            int affected = repo.softDeleteById(id);
            logger.debug("软删除实体 {} ID: {} 影响行数: {}", entityName, id, affected);
            return affected > 0;
        } catch (Exception e) {
            logger.error("软删除实体失败: {} ID: {}, 错误: {}", entityName, id, e.getMessage(), e);
            return false;
        }
    }

    /**
     * 恢复软删除的实体（推荐使用SoftDeleteService）
     * @param entityName 实体名称
     * @param id 实体ID
     * @return 是否恢复成功
     * @deprecated 推荐使用 SoftDeleteService.restore()
     */
    @Deprecated
    public boolean restoreEntity(String entityName, Integer id) {
        try {
            CustomRepository<?, Integer> repo = getJpaRepository(entityName);
            int affected = repo.restoreById(id);
            logger.debug("恢复软删除实体 {} ID: {} 影响行数: {}", entityName, id, affected);
            return affected > 0;
        } catch (Exception e) {
            logger.error("恢复软删除实体失败: {} ID: {}, 错误: {}", entityName, id, e.getMessage(), e);
            return false;
        }
    }

    /**
     * 禁用JpaRepository的物理删除方法
     * 注意：此方法已被重写为软删除，不会真正物理删除数据
     * @param entityName 实体名称
     * @param id 实体ID
     * @return 是否删除成功
     */
    public boolean deleteById(String entityName, Integer id) {
        logger.warn("调用了deleteById方法，已自动转换为软删除: {} ID: {}", entityName, id);
        return softDeleteEntity(entityName, id);
    }

    /**
     * 禁用JpaRepository的批量物理删除方法
     * 注意：此方法已被重写为软删除，不会真正物理删除数据
     * @param entityName 实体名称
     * @param ids 实体ID列表
     * @return 成功删除的数量
     */
    public int deleteByIds(String entityName, List<Integer> ids) {
        logger.warn("调用了deleteByIds方法，已自动转换为批量软删除: {} IDs: {}", entityName, ids);
        
        if (ids == null || ids.isEmpty()) {
            return 0;
        }
        
        try {
            CustomRepository<?, Integer> repo = getJpaRepository(entityName);
            return repo.softDeleteByIds(ids);
        } catch (Exception e) {
            logger.error("批量软删除失败: {} IDs: {}, 错误: {}", entityName, ids, e.getMessage(), e);
            return 0;
        }
    }

    /**
     * 获取服务状态信息
     * @return 状态信息字符串
     */
    public String getServiceStatus() {
        return String.format("DynamicRepositoryService状态: 已注册%d个Repository, 支持实体: %s, 软删除模式: 启用", 
                           getRepositoryCount(), 
                           String.join(", ", getRegisteredEntityNames()));
    }
}



