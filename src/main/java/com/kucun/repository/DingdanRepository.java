package com.kucun.repository;

import org.springframework.stereotype.Repository;
import com.kucun.entity.Dingdan;

@Repository
public interface DingdanRepository extends CustomRepository<Dingdan, Integer> {
}