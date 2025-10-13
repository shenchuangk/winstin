package com.kucun.entity;

import java.util.Date;
import java.util.Objects;

import jakarta.persistence.Column;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.MappedSuperclass;
import jakarta.persistence.PostPersist;
import jakarta.persistence.PostRemove;
import jakarta.persistence.PostUpdate;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreRemove;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Temporal;
import jakarta.persistence.TemporalType;

import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.annotations.Where;

import com.kucun.event.EntityChangeEvent;
import com.kucun.event.EntityChangeEvent.Operation;
import com.kucun.util.SpringContextHolder;

/**
 * 实体基础类，为所有实体提供公共属性和行为
 * <p>
 * 该类是一个抽象基类，实现了EntityBasisId接口，为所有实体类提供了统一的基础字段和操作方法。
 * 使用JPA的@MappedSuperclass注解，表示该类的映射信息将被其子类继承。
 * 同时使用@Where注解实现全局软删除过滤，确保查询默认只返回未删除的实体。
 * </p>
 * 
 * @author 系统生成
 */
@MappedSuperclass
@Where(clause = "deleted = 0") // 添加全局过滤条件，默认只查询未删除的记录
public abstract class EntityBasis implements EntityBasisId {
    
    /**
     * 实体主键ID
     * <p>使用数据库自增策略生成ID值</p>
     */
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    /**
     * 最后更新时间
     * <p>
     * 记录实体最后修改时间，使用@UpdateTimestamp注解在每次更新时自动设置当前时间
     * </p>
     */
    @UpdateTimestamp
    @Column(name = "last_updated", nullable = false, 
            columnDefinition = "DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP")
    @Temporal(TemporalType.TIMESTAMP)
    private Date lastUpdated;

    /**
     * 删除标记
     * <p>
     * 软删除标志，默认为false表示未删除
     * </p>
     */
    @Column(name = "deleted", nullable = false, columnDefinition = "BOOLEAN DEFAULT FALSE")
    private Boolean deleted = false;

    // 基础字段的Getters and Setters
    
    /**
     * 获取最后更新时间
     * @return 最后更新时间
     */
    public Date getLastUpdated() {
        return lastUpdated;
    }

    /**
     * 设置最后更新时间
     * @param lastUpdated 最后更新时间
     */
    public void setLastUpdated(Date lastUpdated) {
        this.lastUpdated = lastUpdated;
    }

    /**
     * 获取删除标记
     * @return 删除标记
     */
    public Boolean getDeleted() {
        return deleted;
    }

    /**
     * 设置删除标记
     * @param deleted 删除标记
     */
    public void setDeleted(Boolean deleted) {
        this.deleted = deleted;
    }

    /**
     * 软删除方法
     * <p>
     * 将实体标记为已删除
     * </p>
     */
    public void softDelete() {
        this.deleted = true;
    }

    /**
     * 恢复被软删除的实体
     * <p>
     * 取消实体的删除标记
     * </p>
     */
    public void restore() {
        this.deleted = false;
    }

    /**
     * 判断实体是否已被删除
     * <p>
     * 安全地检查deleted字段是否为true，避免空指针异常
     * </p>
     * @return 是否已删除
     */
    public boolean isDeleted() {
        return Boolean.TRUE.equals(this.deleted);
    }

    /**
     * JPA删除前回调方法
     * <p>
     * 在实体被删除前自动调用，将物理删除转换为软删除
     * </p>
     */
    @PreRemove
    private void markAsDeleted() {
        softDelete();
    }
   
    /**
     * JPA保存前回调方法
     * <p>
     * 在实体首次保存前自动调用，设置默认值
     * </p>
     */
    @PrePersist
    private void prePersist() {
        if (this.lastUpdated == null) {
            this.lastUpdated = new Date();
        }
        if (this.deleted == null) {
            this.deleted = false;
        }
    }

    /**
     * JPA更新前回调方法
     * <p>
     * 在实体更新前自动调用，更新最后修改时间
     * </p>
     */
    @PreUpdate
    private void preUpdate() {
        this.lastUpdated = new Date();
    }
    
    /**
     * 实体创建后回调
     * 发布创建事件
     */
    @PostPersist
    private void postPersist() {
        publishChangeEvent(Operation.CREATE);
    }
    
    /**
     * 实体更新后回调
     * 发布更新事件
     */
    @PostUpdate
    private void postUpdate() {
        publishChangeEvent(Operation.UPDATE);
    }
    
    /**
     * 实体删除后回调
     * 发布删除事件
     */
    @PostRemove
    private void postRemove() {
        publishChangeEvent(Operation.DELETE);
    }
    
    /**
     * 发布实体变更事件
     * @param operation 操作类型
     */
    private void publishChangeEvent(Operation operation) {
        try {
            // 使用SpringContextHolder获取ApplicationContext并发布事件
            System.out.println("发布实体变更事件: " + operation + "，实体类型: " + this.getClass().getSimpleName());
            
            // 检查SpringContextHolder是否已初始化
            if (SpringContextHolder.isInitialized()) {
                EntityChangeEvent event = new EntityChangeEvent(this, operation);
                SpringContextHolder.publishEvent(event);
                System.out.println("实体变更事件发布成功: " + operation + " on " + this.getClass().getSimpleName());
            } else {
                System.err.println("SpringContextHolder未初始化，无法发布实体变更事件: " + operation);
            }
        } catch (Exception e) {
            System.err.println("发布实体变更事件失败: " + e.getMessage());
            e.printStackTrace();
        }
    }
   
    /**
     * 获取实体ID
     * @return 实体ID
     */
    public Integer getId() {
        return id;
    }

    /**
     * 设置实体ID
     * @param id 实体ID
     */
    public void setId(Integer id) {
        this.id = id;
    }

    /**
     * 构造方法
     * @param id 实体ID
     */
    public EntityBasis(Integer id) {
        super();
        this.id = id;
        this.deleted = false;
    }

    /**
     * 默认构造方法
     * <p>
     * 初始化默认值：deleted=false
     * </p>
     */
    public EntityBasis() {
        super();
        this.deleted = false;
    }

    /**
     * 基于ID的equals方法
     * <p>
     * 两个实体相等当且仅当它们是同一个实例，或它们的ID相等
     * </p>
     * @param obj 比较的对象
     * @return 是否相等
     */
    @Override
    public boolean equals(Object obj) {
        if (this == obj) return true;
        if (obj == null || getClass() != obj.getClass()) return false;
        
        EntityBasis that = (EntityBasis) obj;
        return Objects.equals(id, that.id);
    }

    /**
     * 基于ID的hashCode方法
     * <p>
     * 确保相等的实体具有相同的哈希码
     * </p>
     * @return 哈希码
     */
    @Override
    public int hashCode() {
        return Objects.hash(id);
    }

    /**
     * 实体字符串表示
     * <p>
     * 返回包含实体关键属性的字符串表示
     * </p>
     * @return 实体的字符串表示
     */
    @Override
    public String toString() {
        return String.format("%s{id=%d, deleted=%s, lastUpdated=%s}", 
                           getClass().getSimpleName(), 
                           id, deleted, lastUpdated);
    }

    /**
     * 检查实体是否为新实体（未持久化）
     * @return 是否为新实体
     */
    public boolean isNew() {
        return this.id == null;
    }

    /**
     * 检查实体是否已持久化
     * @return 是否已持久化
     */
    public boolean isPersisted() {
        return this.id != null;
    }
}