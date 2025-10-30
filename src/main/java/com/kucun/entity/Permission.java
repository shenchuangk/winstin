package com.kucun.entity;

/**
 * 权限枚举类
 * 使用位掩码实现多权限组合
 */
public enum Permission {
    /**
     * 查看权限 - 基础权限，允许查看数据
     */
    VIEW(1 << 0, "查看", "允许查看数据"),
    
    /**
     * 消耗权限 - 允许消耗材料
     */
    CONSUME(1 << 1, "消耗", "允许消耗材料"),
    
    /**
     * 订购权限 - 允许订购材料
     */
    ORDER(1 << 2, "订购", "允许订购材料"),
    
    /**
     * 库存调整权限 - 允许调整库存数据
     */
    INVENTORY_ADJUST(1 << 3, "库存调整", "允许调整库存数据"),
    
    /**
     * 管理权限 - 允许管理用户和系统设置
     */
    MANAGE(1 << 4, "管理", "允许管理用户和系统设置");
    
    private final int value;
    private final String name;
    private final String description;
    
    Permission(int value, String name, String description) {
        this.value = value;
        this.name = name;
        this.description = description;
    }
    
    public int getValue() {
        return value;
    }
    
    public String getName() {
        return name;
    }
    
    public String getDescription() {
        return description;
    }
    
    /**
     * 检查指定权限值是否包含当前权限
     * @param permissionValue 权限值
     * @return 是否包含当前权限
     */
    public boolean hasPermission(int permissionValue) {
        return (permissionValue & this.value) == this.value;
    }
    
    /**
     * 组合多个权限
     * @param permissions 要组合的权限列表
     * @return 组合后的权限值
     */
    public static int combinePermissions(Permission... permissions) {
        int combined = 0;
        for (Permission permission : permissions) {
            combined |= permission.value;
        }
        return combined;
    }
    
    /**
     * 获取用户拥有的所有权限
     * @param permissionValue 权限值
     * @return 用户拥有的权限列表
     */
    public static Permission[] getUserPermissions(int permissionValue) {
        Permission[] values = Permission.values();
        int count = 0;
        
        // 计算用户拥有的权限数量
        for (Permission permission : values) {
            if (permission.hasPermission(permissionValue)) {
                count++;
            }
        }
        
        // 创建并填充用户权限数组
        Permission[] userPermissions = new Permission[count];
        int index = 0;
        for (Permission permission : values) {
            if (permission.hasPermission(permissionValue)) {
                userPermissions[index++] = permission;
            }
        }
        
        return userPermissions;
    }
    
    /**
     * 获取权限值对应的权限名称字符串
     * @param permissionValue 权限值
     * @return 权限名称字符串，多个权限用逗号分隔
     */
    public static String getPermissionNames(int permissionValue) {
        StringBuilder names = new StringBuilder();
        for (Permission permission : getUserPermissions(permissionValue)) {
            if (names.length() > 0) {
                names.append(", ");
            }
            names.append(permission.name);
        }
        return names.toString();
    }
}