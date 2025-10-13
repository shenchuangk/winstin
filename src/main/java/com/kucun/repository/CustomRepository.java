package com.kucun.repository;

import java.util.Date;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.NoRepositoryBean;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

/**
 * 自定义Repository基础接口
 * 提供通用的查询方法
 * 
 * @author KuCun System
 * @version 1.0
 * @since 1.0
 */
@NoRepositoryBean
public interface CustomRepository<T, ID> extends JpaRepository<T, ID>{
    
    /**
     * 查询指定时间后的更新记录
     * 
     * @param date 指定时间
     * @return 更新记录列表
     */
    List<T> findByLastUpdatedAfter(Date date);
    
    /**
     * 查询指定时间后的所有变更（更新+删除）
     * 
     * @param since 指定时间
     * @return 变更记录列表
     */
    @Query("SELECT e FROM #{#entityName} e WHERE " +
           "e.lastUpdated > :since")
    List<T> findChangesSince(@Param("since") Date since);
    
    // ==================== 软删除相关方法 ====================
    
    /**
     * 软删除指定ID的实体
     * 
     * @param id 实体ID
     * @return 影响的行数
     */
    @Modifying
    @Transactional
    @Query("UPDATE #{#entityName} e SET e.deleted = true WHERE e.id = :id AND e.deleted = false")
    int softDeleteById(@Param("id") Integer id);
    
    /**
     * 批量软删除指定ID列表的实体
     * 
     * @param ids 实体ID列表
     * @return 影响的行数
     */
    @Modifying
    @Transactional
    @Query("UPDATE #{#entityName} e SET e.deleted = true WHERE e.id IN :ids AND e.deleted = false")
    int softDeleteByIds(@Param("ids") List<ID> ids);
    
    /**
     * 恢复软删除的实体
     * 
     * @param id 实体ID
     * @return 影响的行数
     */
    @Modifying
    @Transactional
    @Query("UPDATE #{#entityName} e SET e.deleted = false WHERE e.id = :id AND e.deleted = true")
    int restoreById(@Param("id") ID id);
    
    /**
     * 批量恢复软删除的实体
     * 
     * @param ids 实体ID列表
     * @return 影响的行数
     */
    @Modifying
    @Transactional
    @Query("UPDATE #{#entityName} e SET e.deleted = false WHERE e.id IN :ids AND e.deleted = true")
    int restoreByIds(@Param("ids") List<ID> ids);
    
    /**
     * 查找所有已删除的实体
     * 
     * @return 已删除的实体列表
     */
    @Query("SELECT e FROM #{#entityName} e WHERE e.deleted = true")
    List<T> findAllDeleted();
    
    /**
     * 查找指定ID的实体（包括已删除的）
     * 
     * @param id 实体ID
     * @return 实体（可能已删除）
     */
    @Query("SELECT e FROM #{#entityName} e WHERE e.id = :id")
    Optional<T> findByIdIncludingDeleted(@Param("id") ID id);
    
    /**
     * 查找所有实体（包括已删除的）
     * 
     * @return 所有实体列表
     */
    @Query("SELECT e FROM #{#entityName} e")
    List<T> findAllIncludingDeleted();
    
    /**
     * 统计未删除的实体数量
     * 
     * @return 未删除的实体数量
     */
    @Query("SELECT COUNT(e) FROM #{#entityName} e WHERE e.deleted = false")
    long countActive();
    
    /**
     * 统计已删除的实体数量
     * 
     * @return 已删除的实体数量
     */
    @Query("SELECT COUNT(e) FROM #{#entityName} e WHERE e.deleted = true")
    long countDeleted();
    
    /**
     * 物理删除已软删除的实体
     * 
     * @return 影响的行数
     */
    @Modifying
    @Transactional
    @Query("DELETE FROM #{#entityName} e WHERE e.deleted = true")
    int physicalDeleteOldSoftDeleted();
}