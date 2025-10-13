package com.kucun.entity;

import java.util.Date;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import com.fasterxml.jackson.databind.annotation.JsonSerialize;
import com.kucun.dto.FullEntitySerializer;

/**
 * 微信小程序用户实体类
 * 用于对接微信小程序注册申请
 */
@Entity
@Table(name = "wechat_user")
@JsonSerialize(using = FullEntitySerializer.class)
public class WechatUser extends EntityBasis {
    
    /**
     * 微信用户唯一标识
     */
    @Column(nullable = false, unique = true)
    private String openid;
    
    /**
     * 微信会话密钥
     */
    private String sessionKey;
    
    /**
     * 用户昵称
     */
    private String nickname;
    
    /**
     * 用户头像URL
     */
    private String avatarUrl;
    
    /**
     * 手机号码
     */
    private String phoneNumber;
    
    /**
     * 关联的系统用户ID
     */
    @Column(unique = true)
    private Long userId;
    
    /**
     * 注册时间
     */
    @Column(nullable = false)
    private Date createTime = new Date();
    
    /**
     * 账号状态：1-审核通过，0-未审核，-1-审核未通过
     */
    private Integer status = 1;
    
    public WechatUser() {
        super();
    }
    
    public WechatUser(String openid, String sessionKey, String nickname, String avatarUrl) {
        super();
        this.openid = openid;
        this.sessionKey = sessionKey;
        this.nickname = nickname;
        this.avatarUrl = avatarUrl;
    }
    
    // Getters and Setters
    public String getOpenid() {
        return openid;
    }
    
    public void setOpenid(String openid) {
        this.openid = openid;
    }
    
    public String getSessionKey() {
        return sessionKey;
    }
    
    public void setSessionKey(String sessionKey) {
        this.sessionKey = sessionKey;
    }
    
    public String getNickname() {
        return nickname;
    }
    
    public void setNickname(String nickname) {
        this.nickname = nickname;
    }
    
    public String getAvatarUrl() {
        return avatarUrl;
    }
    
    public void setAvatarUrl(String avatarUrl) {
        this.avatarUrl = avatarUrl;
    }
    
    public String getPhoneNumber() {
        return phoneNumber;
    }
    
    public void setPhoneNumber(String phoneNumber) {
        this.phoneNumber = phoneNumber;
    }
    
    public Long getUserId() {
        return userId;
    }
    
    public void setUserId(Long userId) {
        this.userId = userId;
    }
    
    public Date getCreateTime() {
        return createTime;
    }
    
    public void setCreateTime(Date createTime) {
        this.createTime = createTime;
    }
    
    public Integer getStatus() {
        return status;
    }
    
    public void setStatus(Integer status) {
        this.status = status;
    }
}