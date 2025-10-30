package com.kucun.repository;

import org.springframework.stereotype.Repository;
import com.kucun.entity.Jinhuo;
import com.kucun.entity.Dingdan_bancai;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

@Repository
public interface JinhuoRepository extends CustomRepository<Jinhuo, Integer> {

    /**
     * 将所有引用 toDelete 的进货记录重指向到 keeper（更新关联对象，而非其 id）
     */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE Jinhuo j SET j.dingdan_bancai = :keeper WHERE j.dingdan_bancai.id = :toDeleteId")
    int reassignDingdanBancai(@Param("keeper") Dingdan_bancai keeper, @Param("toDeleteId") Integer toDeleteId);
}