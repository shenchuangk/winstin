package com.kucun.repository;

import java.util.Optional;

import org.springframework.stereotype.Repository;
import com.kucun.entity.WechatUser;

@Repository
public interface WechatUserRepository extends CustomRepository<WechatUser, Integer> {

}