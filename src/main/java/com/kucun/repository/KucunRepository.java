package com.kucun.repository;

import com.kucun.entity.Bancai;
import com.kucun.entity.Kucun;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * 库存Repository接口
 * 
 * @author KuCun System
 * @version 1.0
 * @since 1.0
 */
@Repository
public interface KucunRepository extends CustomRepository<Kucun, Integer> {

    /**
     * 根据板材查找库存
     * 
     * @param bancai 板材对象
     * @return 库存对象
     */
    Kucun findByBancai(Bancai bancai);
    
    /**
     * 根据板材ID查找库存列表
     * 
     * @param bancaiId 板材ID
     * @return 库存列表
     */
    @Query("SELECT k FROM Kucun k WHERE k.bancai.id = :bancaiId")
    List<Kucun> findByBancaiId(@Param("bancaiId") Integer bancaiId);
}
