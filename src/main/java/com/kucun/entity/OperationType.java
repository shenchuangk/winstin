package com.kucun.entity;

/**
 * 进货操作类型枚举
 * 定义了库存系统中的各种操作类型
 */
public enum OperationType {
    /**
     * 采购入库 - 板材采购并入库的操作
     */
    PURCHASE(1, "采购入库"),
    
    /**
     * 生产消耗 - 生产过程中消耗板材的操作
     */
    CONSUME(2, "生产消耗"),
    
    /**
     * 库存调整 - 对库存数量进行调整的操作
     */
    STOCK_IN(3, "库存调整"),
    
    /**
     * 库存分配 - 对库存进行分配的操作
     */
    STOCK_ALLOCATE(4, "库存分配");
    
    private final int code;
    private final String description;
    
    /**
     * 构造函数
     * @param code 操作类型代码
     * @param description 操作类型描述
     */
    OperationType(int code, String description) {
        this.code = code;
        this.description = description;
    }
    
    /**
     * 获取操作类型代码
     * @return 操作类型代码
     */
    public int getCode() {
        return code;
    }
    
    /**
     * 获取操作类型描述
     * @return 操作类型描述
     */
    public String getDescription() {
        return description;
    }
    
    /**
     * 根据代码获取操作类型枚举
     * @param code 操作类型代码
     * @return 对应的操作类型枚举，如果没有找到则返回null
     */
    public static OperationType fromCode(int code) {
        for (OperationType type : OperationType.values()) {
            if (type.code == code) {
                return type;
            }
        }
        return null;
    }
}