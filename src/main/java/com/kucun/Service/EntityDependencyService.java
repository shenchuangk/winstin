package com.kucun.Service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import jakarta.persistence.EntityManager;
import jakarta.persistence.Query;
import java.io.Serializable;

/**
 * 实体依赖关系检查服务
 */
@Service
public class EntityDependencyService {
    
    @Autowired
    private EntityManager entityManager;
    
    /**
     * 检查实体是否有依赖关系
     * @param entityClass 实体类
     * @param entityId 实体ID
     * @return 是否有依赖关系
     */
    public boolean hasDependencies(Class<?> entityClass, Serializable entityId) {
        if (entityClass == null || entityId == null) {
            return false;
        }
        
        String entityName = entityClass.getSimpleName();
        
        try {
            // 根据不同的实体类型检查依赖关系
            switch (entityName) {
                case "Bancai":
                    return checkBancaiDependencies(entityId);
                case "User":
                    return checkUserDependencies(entityId);
                case "Dingdan":
                    return checkDingdanDependencies(entityId);
                case "Chanpin":
                    return checkChanpinDependencies(entityId);
                case "Zujian":
                    return checkZujianDependencies(entityId);
                default:
                    return false;
            }
        } catch (Exception e) {
            // 如果查询出错，为了安全起见返回true（不允许删除）
            return true;
        }
    }
    
    /**
     * 检查板材的依赖关系
     */
    private boolean checkBancaiDependencies(Serializable bancaiId) {
        // 检查是否在订单板材中被引用
        String jpql = "SELECT COUNT(db) FROM DingdanBancai db WHERE db.bancai.id = :bancaiId";
        Query query = entityManager.createQuery(jpql);
        query.setParameter("bancaiId", bancaiId);
        Long count = (Long) query.getSingleResult();
        
        if (count > 0) {
            return true;
        }
        
        // 检查是否在库存中被引用
        jpql = "SELECT COUNT(k) FROM Kucun k WHERE k.bancai.id = :bancaiId";
        query = entityManager.createQuery(jpql);
        query.setParameter("bancaiId", bancaiId);
        count = (Long) query.getSingleResult();
        
        return count > 0;
    }
    
    /**
     * 检查用户的依赖关系
     */
    private boolean checkUserDependencies(Serializable userId) {
        // 检查是否在进货记录中被引用
        String jpql = "SELECT COUNT(j) FROM Jinhuo j WHERE j.user.id = :userId";
        Query query = entityManager.createQuery(jpql);
        query.setParameter("userId", userId);
        Long count = (Long) query.getSingleResult();
        
        return count > 0;
    }
    
    /**
     * 检查订单的依赖关系
     */
    private boolean checkDingdanDependencies(Serializable dingdanId) {
        // 检查是否有订单板材
        String jpql = "SELECT COUNT(db) FROM DingdanBancai db WHERE db.dingdan.id = :dingdanId";
        Query query = entityManager.createQuery(jpql);
        query.setParameter("dingdanId", dingdanId);
        Long count = (Long) query.getSingleResult();
        
        if (count > 0) {
            return true;
        }
        
        // 检查是否有订单产品
        jpql = "SELECT COUNT(dc) FROM Dingdan_chanpin dc WHERE dc.dingdan.id = :dingdanId";
        query = entityManager.createQuery(jpql);
        query.setParameter("dingdanId", dingdanId);
        count = (Long) query.getSingleResult();
        
        return count > 0;
    }
    
    /**
     * 检查产品的依赖关系
     */
    private boolean checkChanpinDependencies(Serializable chanpinId) {
        // 检查是否在订单产品中被引用
        String jpql = "SELECT COUNT(dc) FROM Dingdan_chanpin dc WHERE dc.chanpin.id = :chanpinId";
        Query query = entityManager.createQuery(jpql);
        query.setParameter("chanpinId", chanpinId);
        Long count = (Long) query.getSingleResult();
        
        if (count > 0) {
            return true;
        }
        
        // 检查是否在产品组件中被引用
        jpql = "SELECT COUNT(cz) FROM Chanpin_zujian cz WHERE cz.chanpin.id = :chanpinId";
        query = entityManager.createQuery(jpql);
        query.setParameter("chanpinId", chanpinId);
        count = (Long) query.getSingleResult();
        
        return count > 0;
    }
    
    /**
     * 检查组件的依赖关系
     */
    private boolean checkZujianDependencies(Serializable zujianId) {
        // 检查是否在产品组件中被引用
        String jpql = "SELECT COUNT(cz) FROM Chanpin_zujian cz WHERE cz.zujian.id = :zujianId";
        Query query = entityManager.createQuery(jpql);
        query.setParameter("zujianId", zujianId);
        Long count = (Long) query.getSingleResult();
        
        return count > 0;
    }
}