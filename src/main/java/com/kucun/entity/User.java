package com.kucun.entity;

import java.util.Date;
import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.Table;
import javax.persistence.Temporal;
import javax.persistence.TemporalType;

import com.fasterxml.jackson.databind.annotation.JsonSerialize;
import com.kucun.dto.FullEntitySerializer;

/**
 * 用户实体类
 * 
 * @author KuCun System
 * @version 1.0
 * @since 1.0
 */
@Entity
@Table(name="user")
@JsonSerialize(using = FullEntitySerializer.class) 
public class User extends EntityBasis {
    
    /**
     * 名字
     */
    @Column(nullable=false)
    private String name;
    
    /**
     * 账号
     */
    @Column(nullable=false, unique=true)
    private String andy;
    
    /**
     * 密码
     */
    @Column(nullable=false)
    private String pass;
    
    /**
     * 权限
     */
    @Column(nullable=false)
    private int role = 0;
    
    /**
     * 在职状态
     */
    @Column(nullable=false)
    private int incumbency = 0;
    
    /**
     * 最后登录时间
     */
    @Column(name = "last_login_time")
    @Temporal(TemporalType.TIMESTAMP)
    private Date lastLoginTime;

    public User() {
        super();
    }
    
    public User(int id, String name, String andy, String pass) {
        super(id);
        this.name = name;
        this.andy = andy;
        this.pass = pass;
    }

    public String getName() {
        return name;
    }
    
    public void setName(String name) {
        this.name = name;
    }
    
    public String getAndy() {
        return andy;
    }
    
    public void setAndy(String andy) {
        this.andy = andy;
    }
    
    public String getPass() {
        return pass;
    }
    
    public void setPass(String pass) {
        this.pass = pass;
    }

    public int getRole() {
        return role;
    }
    
    public void setRole(int role) {
        this.role = role;
    }
    
    /**
     * 检查用户是否拥有指定权限
     * @param permission 要检查的权限
     * @return 是否拥有该权限
     */
    public boolean hasPermission(Permission permission) {
        return permission.hasPermission(this.role);
    }
    
    /**
     * 检查用户是否拥有多个指定权限中的至少一个
     * @param permissions 要检查的权限列表
     * @return 是否拥有任一指定权限
     */
    public boolean hasAnyPermission(Permission... permissions) {
        for (Permission permission : permissions) {
            if (hasPermission(permission)) {
                return true;
            }
        }
        return false;
    }
    
    /**
     * 检查用户是否拥有所有指定权限
     * @param permissions 要检查的权限列表
     * @return 是否拥有所有指定权限
     */
    public boolean hasAllPermissions(Permission... permissions) {
        for (Permission permission : permissions) {
            if (!hasPermission(permission)) {
                return false;
            }
        }
        return true;
    }
    
    /**
     * 获取用户拥有的所有权限
     * @return 用户权限数组
     */
    public Permission[] getUserPermissions() {
        return Permission.getUserPermissions(this.role);
    }
    
    /**
     * 获取用户权限的可读名称
     * @return 权限名称字符串
     */
    public String getPermissionNames() {
        return Permission.getPermissionNames(this.role);
    }
    
    /**
     * 设置用户权限
     * @param permissions 要设置的权限列表
     */
    public void setPermissions(Permission... permissions) {
        this.role = Permission.combinePermissions(permissions);
    }
    
    /**
     * 添加权限到用户
     * @param permission 要添加的权限
     */
    public void addPermission(Permission permission) {
        this.role |= permission.getValue();
    }
    
    /**
     * 移除用户的权限
     * @param permission 要移除的权限
     */
    public void removePermission(Permission permission) {
        this.role &= ~permission.getValue();
    }

    public int getIncumbency() {
        return incumbency;
    }
    
    public void setIncumbency(int incumbency) {
        this.incumbency = incumbency;
    }
    
    public Date getLastLoginTime() {
        return lastLoginTime;
    }
    
    public void setLastLoginTime(Date lastLoginTime) {
        this.lastLoginTime = lastLoginTime;
    }
}