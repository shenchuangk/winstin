package com.kucun.dto.validation;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import jakarta.validation.Constraint;
import jakarta.validation.Payload;

@Target({ElementType.TYPE})
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = UniqueEntityValidator.class)
public @interface UniqueEntity {
    String message() default "实体已存在";
    Class<?>[] groups() default {};
    Class<? extends Payload>[] payload() default {};
    String repositoryName(); // 对应的Repository名称
    String[] fields(); // 需要检查唯一性的字段
}