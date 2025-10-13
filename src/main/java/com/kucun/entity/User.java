package com.kucun.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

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

    public int getIncumbency() {
        return incumbency;
    }
    
    public void setIncumbency(int incumbency) {
        this.incumbency = incumbency;
    }
}