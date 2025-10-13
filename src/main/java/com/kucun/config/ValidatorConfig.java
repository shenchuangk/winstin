package com.kucun.config;

import com.kucun.dto.validation.UniqueEntityValidator;
import jakarta.annotation.PostConstruct;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.context.annotation.Configuration;

/**
 * 验证器配置类
 * <p>
 * 用于配置自定义验证器，解决 ConstraintValidator 中依赖注入的问题。
 * 由于 ConstraintValidator 是由 Hibernate Validator 管理而不是 Spring 容器管理，
 * 所以需要手动将 Spring Bean 注入到验证器中。
 * </p>
 * 
 * @author KuCun System
 * @version 1.0
 * @since 1.0
 */
@Configuration
public class ValidatorConfig {

    @PersistenceContext
    private EntityManager entityManager;

    /**
     * 在 Spring 容器初始化完成后，将 EntityManager 注入到 UniqueEntityValidator 中
     */
    @PostConstruct
    public void setupValidator() {
        UniqueEntityValidator.setEntityManager(entityManager);
    }
}