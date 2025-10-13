package com.kucun.Service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import com.kucun.repository.CustomRepository;

import java.util.Calendar;
import java.util.Collections;
import java.util.Date;
import java.util.List;
import java.util.Optional;

/**
 * 软删除服务
 * 统一管理所有实体的软删除操作
 * 
 * @author KuCun System
 * @version 1.0
 * @since 1.0
 */
@Service
@Transactional
public class SoftDeleteService {

    private static final Logger logger = LoggerFactory.getLogger(SoftDeleteService.class);

    @Autowired
    private DynamicRepositoryService dynamicRepositoryService;

    /**
     * 软删除指定实体
     * 
     * @param entityName 实体名称
     * @param id 实体ID
     * @return 是否删除成功
     */
    @SuppressWarnings("unchecked")
    public boolean softDelete(String entityName, Integer id) {
        try {
            logger.info("开始软删除实体: {} ID: {}", entityName, id);
            
            CustomRepository<?, Integer> repository = (CustomRepository<?, Integer>) dynamicRepositoryService.getJpaRepository(entityName);
            int affected = repository.softDeleteById(id);
            
            boolean success = affected > 0;
            if (success) {
                logger.info("成功软删除实体: {} ID: {}", entityName, id);
            } else {
                logger.warn("软删除失败，可能实体不存在或已删除: {} ID: {}", entityName, id);
            }
            
            return success;
        } catch (Exception e) {
            logger.error("软删除实体失败: {} ID: {}, 错误: {}", entityName, id, e.getMessage(), e);
            return false;
        }
    }

    /**
     * 批量软删除实体
     * 
     * @param entityName 实体名称
     * @param ids 实体ID列表
     * @return 成功删除的数量
     */
    @SuppressWarnings("unchecked")
    public int batchSoftDelete(String entityName, List<Integer> ids) {
        if (ids == null || ids.isEmpty()) {
            logger.warn("批量软删除的ID列表为空: {}", entityName);
            return 0;
        }

        try {
            logger.info("开始批量软删除实体: {} 数量: {}", entityName, ids.size());
            
            CustomRepository<?, Integer> repository = (CustomRepository<?, Integer>) dynamicRepositoryService.getJpaRepository(entityName);
            int affected = repository.softDeleteByIds(ids);
            
            logger.info("批量软删除完成: {} 影响行数: {}", entityName, affected);
            return affected;
        } catch (Exception e) {
            logger.error("批量软删除实体失败: {} IDs: {}, 错误: {}", entityName, ids, e.getMessage(), e);
            return 0;
        }
    }

    /**
     * 恢复软删除的实体
     * 
     * @param entityName 实体名称
     * @param id 实体ID
     * @return 是否恢复成功
     */
    @SuppressWarnings("unchecked")
    public boolean restore(String entityName, Integer id) {
        try {
            logger.info("开始恢复软删除实体: {} ID: {}", entityName, id);
            
            CustomRepository<?, Integer> repository = (CustomRepository<?, Integer>) dynamicRepositoryService.getJpaRepository(entityName);
            int affected = repository.restoreById(id);
            
            boolean success = affected > 0;
            if (success) {
                logger.info("成功恢复软删除实体: {} ID: {}", entityName, id);
            } else {
                logger.warn("恢复失败，可能实体不存在或未删除: {} ID: {}", entityName, id);
            }
            
            return success;
        } catch (Exception e) {
            logger.error("恢复软删除实体失败: {} ID: {}, 错误: {}", entityName, id, e.getMessage(), e);
            return false;
        }
    }

    /**
     * 批量恢复软删除的实体
     * 
     * @param entityName 实体名称
     * @param ids 实体ID列表
     * @return 成功恢复的数量
     */
    @SuppressWarnings("unchecked")
    public int batchRestore(String entityName, List<Integer> ids) {
        if (ids == null || ids.isEmpty()) {
            logger.warn("批量恢复的ID列表为空: {}", entityName);
            return 0;
        }

        try {
            logger.info("开始批量恢复软删除实体: {} 数量: {}", entityName, ids.size());
            
            CustomRepository<?, Integer> repository = (CustomRepository<?, Integer>) dynamicRepositoryService.getJpaRepository(entityName);
            int affected = repository.restoreByIds(ids);
            
            logger.info("批量恢复完成: {} 影响行数: {}", entityName, affected);
            return affected;
        } catch (Exception e) {
            logger.error("批量恢复软删除实体失败: {} IDs: {}, 错误: {}", entityName, ids, e.getMessage(), e);
            return 0;
        }
    }

    /**
     * 获取所有已删除的实体
     * 
     * @param entityName 实体名称
     * @return 已删除的实体列表
     */
    @Transactional(readOnly = true)
    @SuppressWarnings("unchecked")
    public List<?> findAllDeleted(String entityName) {
        try {
            CustomRepository<?, Integer> repository = (CustomRepository<?, Integer>) dynamicRepositoryService.getJpaRepository(entityName);
            List<?> deletedEntities = repository.findAllDeleted();
            
            logger.debug("查询到 {} 个已删除的 {} 实体", deletedEntities.size(), entityName);
            return deletedEntities;
        } catch (Exception e) {
            logger.error("查询已删除实体失败: {}, 错误: {}", entityName, e.getMessage(), e);
            return Collections.emptyList();
        }
    }

    /**
     * 查找实体（包括已删除的）
     * 
     * @param entityName 实体名称
     * @param id 实体ID
     * @return 实体（可能已删除）
     */
    @Transactional(readOnly = true)
    @SuppressWarnings("unchecked")
    public Optional<?> findByIdIncludingDeleted(String entityName, Integer id) {
        try {
            CustomRepository<?, Integer> repository = (CustomRepository<?, Integer>) dynamicRepositoryService.getJpaRepository(entityName);
            return repository.findByIdIncludingDeleted(id);
        } catch (Exception e) {
            logger.error("查询实体失败（包括已删除）: {} ID: {}, 错误: {}", entityName, id, e.getMessage(), e);
            return Optional.empty();
        }
    }

    /**
     * 获取实体统计信息
     * 
     * @param entityName 实体名称
     * @return 统计信息
     */
    @Transactional(readOnly = true)
    @SuppressWarnings("unchecked")
    public EntityStatistics getStatistics(String entityName) {
        try {
            CustomRepository<?, Integer> repository = (CustomRepository<?, Integer>) dynamicRepositoryService.getJpaRepository(entityName);
            
            long activeCount = repository.countActive();
            long deletedCount = repository.countDeleted();
            long totalCount = activeCount + deletedCount;
            
            return new EntityStatistics(entityName, activeCount, deletedCount, totalCount);
        } catch (Exception e) {
            logger.error("获取实体统计信息失败: {}, 错误: {}", entityName, e.getMessage(), e);
            return new EntityStatistics(entityName, 0, 0, 0);
        }
    }

    /**
     * 物理删除所有软删除记录
     * 
     * @param entityName 实体名称
     * @return 物理删除的记录数
     */
    @SuppressWarnings("unchecked")
    public int cleanupOldSoftDeleted(String entityName) {
        try {
            logger.info("开始清理所有软删除记录: {}", entityName);
            
            CustomRepository<?, Integer> repository = (CustomRepository<?, Integer>) dynamicRepositoryService.getJpaRepository(entityName);
            int affected = repository.physicalDeleteOldSoftDeleted();
            
            logger.info("清理软删除记录完成: {} 删除记录数: {}", entityName, affected);
            return affected;
        } catch (Exception e) {
            logger.error("清理软删除记录失败: {}, 错误: {}", entityName, e.getMessage(), e);
            return 0;
        }
    }

    /**
     * 清理所有实体的软删除记录
     * 
     * @return 总共物理删除的记录数
     */
    public int cleanupAllOldSoftDeleted() {
        int totalDeleted = 0;
        
        for (String entityName : dynamicRepositoryService.getRegisteredEntityNames()) {
            try {
                int deleted = cleanupOldSoftDeleted(entityName);
                totalDeleted += deleted;
            } catch (Exception e) {
                logger.error("清理实体 {} 的记录时发生错误: {}", entityName, e.getMessage(), e);
            }
        }
        
        logger.info("全局清理软删除记录完成，总删除记录数: {}", totalDeleted);
        return totalDeleted;
    }

    /**
     * 实体统计信息类
     */
    public static class EntityStatistics {
        private final String entityName;
        private final long activeCount;
        private final long deletedCount;
        private final long totalCount;

        public EntityStatistics(String entityName, long activeCount, long deletedCount, long totalCount) {
            this.entityName = entityName;
            this.activeCount = activeCount;
            this.deletedCount = deletedCount;
            this.totalCount = totalCount;
        }

        public String getEntityName() { return entityName; }
        public long getActiveCount() { return activeCount; }
        public long getDeletedCount() { return deletedCount; }
        public long getTotalCount() { return totalCount; }
        
        public double getDeletedPercentage() {
            return totalCount > 0 ? (double) deletedCount / totalCount * 100 : 0;
        }

        @Override
        public String toString() {
            return String.format("EntityStatistics{entity='%s', active=%d, deleted=%d, total=%d, deletedPercentage=%.2f%%}", 
                               entityName, activeCount, deletedCount, totalCount, getDeletedPercentage());
        }
    }
}