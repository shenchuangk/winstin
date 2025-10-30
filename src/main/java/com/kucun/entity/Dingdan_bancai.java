package com.kucun.entity;

import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.ManyToOne;
import javax.persistence.Table;
import javax.persistence.Transient;
import javax.persistence.UniqueConstraint;
import javax.persistence.PrePersist;
import javax.persistence.PreUpdate;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.kucun.dto.validation.UniqueEntity;

/**
 * 订单订购记录，
 * @author Administrator
 *
 */
@Entity
@Table(name="dingdan_bancai", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"dingdan_id", "chanpin_id", "zujian_id", "bancai_id"})
})
@UniqueEntity(
    repositoryName = "dingdan_bancai",
    fields = {"dingdan","chanpin","zujian","bancai"},
    message = "订单下已有该板材配置"
)
public class Dingdan_bancai extends EntityBasis{
    
    @PrePersist
    @PreUpdate
    private void applyDefaults() {
        if (this.danjia == null) {
            this.danjia = 0;
        }
        if (this.yixiaohao == null) {
            this.yixiaohao = 0;
        }
        // 兜底 deleted（来自父类），避免 NOT NULL 约束问题
        try {
            java.lang.reflect.Method getDeleted = this.getClass().getMethod("getDeleted");
            Object deletedVal = getDeleted.invoke(this);
            if (deletedVal == null) {
                java.lang.reflect.Method setDeleted = this.getClass().getMethod("setDeleted", Boolean.class);
                setDeleted.invoke(this, Boolean.FALSE);
            }
        } catch (NoSuchMethodException ignore) {
            // 父类未提供 deleted 方法则忽略
        } catch (Exception ignore) {
            // 反射失败不影响主流程
        }
    }

	//订单
	@ManyToOne(optional=true)
	private Dingdan dingdan;
	//产品
	@ManyToOne(optional=true)
	private Chanpin chanpin;
	//组件
	@ManyToOne(optional=true)
	private Zujian zujian;
	//板材
	@ManyToOne
	private Bancai bancai;
	@Column(nullable=false)
	private Integer shuliang;
	@Column(nullable=false)
	private Integer yixiaohao = 0; // 已消耗数量
	@Column(nullable=false)
	private Integer danjia; // 单价
	private String beizhu; // 备注
    // 新增 transient 字段（不参与数据库存储）
    @Transient
    @JsonIgnore // 不参与序列化
    private Integer currentUserId;

    // Getter 和 Setter
    public Integer getCurrentUserId() {
        return currentUserId;
    }

    public void setCurrentUserId(Integer currentUserId) {
        this.currentUserId = currentUserId;
    }
	public Dingdan getDingdan() {
		return dingdan;
	}
	public void setDingdan(Dingdan dingdan) {
		this.dingdan = dingdan;
	}
	public Chanpin getChanpin() {
		return chanpin;
	}
	public void setChanpin(Chanpin chanpin) {
		this.chanpin = chanpin;
	}
	public Zujian getZujian() {
		return zujian;
	}
	public void setZujian(Zujian zujian) {
		this.zujian = zujian;
	}
	public Bancai getBancai() {
		return bancai;
	}
	public void setBancai(Bancai bancai) {
		this.bancai = bancai;
	}
	public Integer getShuliang() {
		return shuliang;
	}
	public void setShuliang(Integer shuliang) {
		this.shuliang = shuliang;
	}
	
	public Integer getYixiaohao() {
		return yixiaohao;
	}
	
	public void setYixiaohao(Integer yixiaohao) {
		this.yixiaohao = yixiaohao;
	}
	
	public Integer getDanjia() {
		return danjia;
	}
	
	public void setDanjia(Integer danjia) {
		this.danjia = danjia;
	}
	
	public String getBeizhu() {
		return beizhu;
	}
	
	public void setBeiZhu(String beizhu) {
		this.beizhu = beizhu;
	}
}