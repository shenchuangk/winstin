package com.kucun.repository;

import org.springframework.stereotype.Repository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import com.kucun.entity.Dingdan_bancai;
import com.kucun.entity.Bancai;
import com.kucun.entity.Dingdan;
import com.kucun.entity.Chanpin;
import com.kucun.entity.Zujian;
import java.util.List;

@Repository
public interface Dingdan_bancaiRepository extends CustomRepository<Dingdan_bancai, Integer> {
    
    /**
     * 根据订单ID和板材ID查找订单板材记录
     * 
     * @param dingdanId 订单ID
     * @param bancaiId 板材ID
     * @return 订单板材记录列表
     */
    @Query("SELECT db FROM Dingdan_bancai db WHERE db.dingdan.id = :dingdanId AND db.bancai.id = :bancaiId")
    List<Dingdan_bancai> findByDingdanIdAndBancaiId(@Param("dingdanId") Integer dingdanId, @Param("bancaiId") Integer bancaiId);
    
    /**
     * 根据订单ID查找所有订单板材记录
     * 
     * @param dingdanId 订单ID
     * @return 订单板材记录列表
     */
    @Query("SELECT db FROM Dingdan_bancai db WHERE db.dingdan.id = :dingdanId")
    List<Dingdan_bancai> findByDingdanId(@Param("dingdanId") Integer dingdanId);
    
    /**
     * 根据板材ID查找所有订单板材记录
     * 
     * @param bancaiId 板材ID
     * @return 订单板材记录列表
     */
    @Query("SELECT db FROM Dingdan_bancai db WHERE db.bancai.id = :bancaiId")
    List<Dingdan_bancai> findByBancaiId(@Param("bancaiId") Integer bancaiId);
    
    /**
     * 根据板材实体查找所有订单板材记录
     */
    List<Dingdan_bancai> findByBancai(Bancai bancai);
    
    /**
     * 根据板材实体查找未分配的订单板材记录（订单为null）
     */
    List<Dingdan_bancai> findByBancaiAndDingdanIsNull(Bancai bancai);
    
    /**
     * 根据订单、产品、组件和板材查找订单板材记录
     */
    List<Dingdan_bancai> findByDingdanAndChanpinAndZujianAndBancai(Dingdan dingdan, Chanpin chanpin, Zujian zujian, Bancai bancai);
    
    /**
     * 根据订单、产品和板材查找订单板材记录（组件为null）
     */
    List<Dingdan_bancai> findByDingdanAndChanpinAndBancaiAndZujianIsNull(Dingdan dingdan, Chanpin chanpin, Bancai bancai);
    
    /**
     * 根据订单和板材查找订单板材记录（产品和组件都为null）
     */
    List<Dingdan_bancai> findByDingdanAndBancaiAndChanpinIsNullAndZujianIsNull(Dingdan dingdan, Bancai bancai);
}