package com.kucun.repository;

import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.kucun.entity.User;

/**
 * 用户Repository接口
 * 
 * @author KuCun System
 * @version 1.0
 * @since 1.0
 */
@Repository
public interface UserRepository extends CustomRepository<User, Integer> {

    /**
     * 登录验证（已废弃，建议使用findByAndy）
     */
    @Query(value="select * from user where andy=:andy and pass=:pass",nativeQuery = true)
    User GetUsers(@Param(value="andy")String andy, @Param("pass")String pass);
    
    /**
     * 根据用户名查找用户
     */
    @Query(value="select * from user where andy=:andy",nativeQuery = true)
    User findByAndy(@Param(value="andy")String andy);
}