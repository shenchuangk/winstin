package com.kucun.util;

import org.springframework.beans.BeansException;
import org.springframework.context.ApplicationContext;
import org.springframework.context.ApplicationContextAware;
import org.springframework.stereotype.Component;

/**
 * Spring上下文持有者，提供静态方法获取ApplicationContext实例
 * <p>
 * 该类实现ApplicationContextAware接口，在Spring容器启动时自动注入ApplicationContext
 * 并提供静态方法供系统中任何类获取Spring容器实例，特别适用于非Spring管理的Bean（如JPA实体类）
 * 获取Spring容器中的Bean或发布事件
 * </p>
 * 
 * @author 系统生成
 */
@Component
public class SpringContextHolder implements ApplicationContextAware {
    
    /**
     * 全局ApplicationContext实例
     */
    private static ApplicationContext applicationContext;
    
    /**
     * Spring容器启动时自动调用，注入ApplicationContext
     */
    @Override
    public void setApplicationContext(ApplicationContext context) throws BeansException {
        if (SpringContextHolder.applicationContext == null) {
            SpringContextHolder.applicationContext = context;
            System.out.println("SpringContextHolder初始化成功，ApplicationContext已注入");
        }
    }
    
    /**
     * 获取ApplicationContext实例
     * @return ApplicationContext实例
     */
    public static ApplicationContext getApplicationContext() {
        return applicationContext;
    }
    
    /**
     * 检查ApplicationContext是否已初始化
     * @return 是否已初始化
     */
    public static boolean isInitialized() {
        return applicationContext != null;
    }
    
    /**
     * 根据名称获取Bean
     * @param name Bean名称
     * @return Bean实例
     */
    @SuppressWarnings("unchecked")
    public static <T> T getBean(String name) {
        if (applicationContext == null) {
            throw new IllegalStateException("SpringContextHolder未初始化，ApplicationContext为null");
        }
        return (T) applicationContext.getBean(name);
    }
    
    /**
     * 根据类型获取Bean
     * @param requiredType Bean类型
     * @return Bean实例
     */
    public static <T> T getBean(Class<T> requiredType) {
        if (applicationContext == null) {
            throw new IllegalStateException("SpringContextHolder未初始化，ApplicationContext为null");
        }
        return applicationContext.getBean(requiredType);
    }
    
    /**
     * 发布事件
     * @param event 事件对象
     */
    public static void publishEvent(Object event) {
        if (applicationContext == null) {
            System.err.println("SpringContextHolder未初始化，ApplicationContext为null，无法发布事件");
            return;
        }
        applicationContext.publishEvent(event);
    }
}