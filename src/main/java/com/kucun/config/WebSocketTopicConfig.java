package com.kucun.config;

import org.springframework.context.annotation.Configuration;

/**
 * WebSocket主题配置
 * 定义了系统中所有可用的WebSocket订阅主题
 * 
 * @author KuCun System
 * @version 1.0
 */
@Configuration
public class WebSocketTopicConfig {

    // 用户专用主题（基于用户ID），保留动态生成方式
    public static final String TOPIC_USER_PERSONAL_PREFIX = "/topic/user/";
    
    /**
     * 获取用户个人主题
     * @param userId 用户ID
     * @return 用户个人主题路径
     */
    public static String getUserPersonalTopic(Integer userId) {
        return TOPIC_USER_PERSONAL_PREFIX + userId;
    }
    
    /**
     * 获取实体类型对应的主题（字符串形式）
     * @param entityType 实体类型名称
     * @return 对应的主题路径
     */
    public static String getEntityTopic(String entityType) {
        return "/topic/" + entityType.toLowerCase() + "-updates";
    }

    /**
     * 获取实体类型对应的主题（Class形式）
     * @param entityClass 实体Class
     * @return 对应的主题路径
     */
    public static String getEntityTopic(Class<?> entityClass) {
        return getEntityTopic(entityClass.getSimpleName());
    }
}