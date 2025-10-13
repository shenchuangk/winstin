package com.kucun.repository;

import org.springframework.stereotype.Repository;

import com.kucun.entity.Chanpin;

/**
 * 产品Repository接口
 * @author Administrator
 */
@Repository
public interface ChanpinRepository extends CustomRepository<Chanpin, Integer> {
}
