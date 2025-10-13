package com.kucun.event;

import org.springframework.context.ApplicationEvent;

import java.io.Serializable;

/**
 * 实体变更事件
 * 用于在JPA实体生命周期事件（创建、更新、删除）发生后发布
 */
public class EntityChangeEvent extends ApplicationEvent {

    private static final long serialVersionUID = 1L;
    
    private final Operation operation;
    
    /**
     * 操作类型枚举
     */
    public enum Operation {
        CREATE, UPDATE, DELETE
    }
    
    /**
     * 构造函数
     * @param source 发生变更的实体
     * @param operation 操作类型
     */
    public EntityChangeEvent(Object source, Operation operation) {
        super(source);
        this.operation = operation;
    }
    
    /**
     * 获取操作类型
     * @return 操作类型
     */
    public Operation getOperation() {
        return operation;
    }
    
    /**
     * 获取发生变更的实体
     * @return 实体对象
     */
    @Override
    public Object getSource() {
        return super.getSource();
    }
}