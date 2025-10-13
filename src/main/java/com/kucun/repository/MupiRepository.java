package com.kucun.repository;

import org.springframework.stereotype.Repository;
import com.kucun.entity.Mupi;

@Repository
public interface MupiRepository extends CustomRepository<Mupi, Integer> {
}