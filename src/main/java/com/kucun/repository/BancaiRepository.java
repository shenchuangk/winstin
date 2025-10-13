package com.kucun.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.kucun.entity.Bancai;

/**
 * 板材Repository接口
 * 
 * @author KuCun System
 * @version 1.0
 * @since 1.0
 */
@Repository
public interface BancaiRepository extends CustomRepository<Bancai, Integer> {

    @Query("SELECT b FROM Bancai b " +
           "JOIN b.caizhi c " +
           "JOIN b.mupi1 m1 " +
           "JOIN b.mupi2 m2 " +
           "WHERE c.name = :caizhiName " +
           "AND m1.name = :mupi1Name " +
           "AND m2.name = :mupi2Name")
    List<Bancai> findComplexJoin(@Param("caizhiName") String caizhiName,
                                @Param("mupi1Name") String mupi1Name,
                                @Param("mupi2Name") String mupi2Name);

    @Query("SELECT COUNT(b) FROM Bancai b " +
           "JOIN b.caizhi c " +
           "JOIN b.mupi1 m1 " +
           "JOIN b.mupi2 m2 " +
           "WHERE c.id = :caizhiid " +
           "AND m1.id = :mupi1id " +
           "AND m2.id = :mupi2id")
    Integer findComplexidCOUNT(@Param("caizhiid") Integer caizhiid,
                                @Param("mupi1id") Integer mupi1id,
                                @Param("mupi2id") Integer mupi2id);

    // 使用JOIN FETCH预加载所有关联
    @Query("SELECT b FROM Bancai b " +
           "LEFT JOIN FETCH b.caizhi " +
           "LEFT JOIN FETCH b.mupi1 " +
           "LEFT JOIN FETCH b.mupi2 " +
           "WHERE b.id = :id")
    Optional<Bancai> findFullDetailById(@Param("id") Integer id);
    
    // 获取板材及其关联的所有木皮信息（包括mupi1和mupi2）
    @Query("SELECT b, c, m1, m2 FROM Bancai b " +
           "JOIN b.caizhi c " +
           "JOIN b.mupi1 m1 " +
           "JOIN b.mupi2 m2 " +
           "WHERE b.id = :id")
    List<Object[]> findFullAssociations(@Param("id") Integer id);
    
    // 批量获取多个板材的完整信息
    @Query("SELECT b FROM Bancai b " +
           "LEFT JOIN FETCH b.caizhi " +
           "LEFT JOIN FETCH b.mupi1 " +
           "LEFT JOIN FETCH b.mupi2 " +
           "WHERE b.id IN :ids")
    List<Bancai> findBatchDetails(@Param("ids") List<Integer> ids);
    
    // 批量获取所有板材的完整信息
    @Query("SELECT b FROM Bancai b " +
           "LEFT JOIN FETCH b.caizhi " +
           "LEFT JOIN FETCH b.mupi1 " +
           "LEFT JOIN FETCH b.mupi2 ")
    List<Bancai> findBatchALLDetails();
    
    // 批量获取多个板材的完整信息
    @Query("SELECT b FROM Bancai b " +
           "LEFT JOIN FETCH b.caizhi " +
           "LEFT JOIN FETCH b.mupi1 " +
           "LEFT JOIN FETCH b.mupi2 " +
           "WHERE b.houdu IN :hou")
    List<Bancai> findBatchHoudu(@Param("hou") List<Double> hou);
    
    @Query("SELECT b FROM Bancai b " +
            "LEFT JOIN FETCH b.caizhi " +
            "LEFT JOIN FETCH b.mupi1 " +
            "LEFT JOIN FETCH b.mupi2 " +
            "LEFT JOIN FETCH b.kucun " +
            "WHERE b.id = :id")
    Optional<Bancai> findByIdWithAssociations(@Param("id") int id);
    
    @Query("SELECT b FROM Bancai b " +
            "LEFT JOIN FETCH b.caizhi " +
            "LEFT JOIN FETCH b.mupi1 " +
            "LEFT JOIN FETCH b.mupi2 " +
            "LEFT JOIN FETCH b.kucun ")
    List<Bancai> findByAllWithAssociations();
}