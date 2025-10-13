package com.kucun.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import com.fasterxml.jackson.databind.annotation.JsonSerialize;
import com.kucun.dto.FullEntitySerializer;
import com.kucun.dto.validation.UniqueEntity;

/**
 * 订单和产品关联
 * @author Administrator
 *
 */
@Entity
@Table(name="dingdan_chanpin", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"dingdan_id", "chanpin_id"})
})
@UniqueEntity(
    repositoryName = "dingdan_chanpin",
    fields = {"dingdan","chanpin"},
    message = "订单下已有该产品"
)
@JsonSerialize(using = FullEntitySerializer.class) 
public class Dingdan_chanpin extends EntityBasis {

	//产品信息
	 @ManyToOne(fetch = FetchType.LAZY)
	    @JoinColumn(name = "dingdan_id") // 指

 
	private Dingdan dingdan;
	 
	 @ManyToOne(fetch = FetchType.LAZY)
	    @JoinColumn(name = "chanpin_id") // 指

 
	private Chanpin chanpin;
	
	@Column(nullable=false)
	private Integer shuliang;//产品数量;
	
	
	
	public Chanpin getChanpin() {
		return chanpin;
	}
	public void setChanpin(Chanpin chanpin) {
		this.chanpin = chanpin;
	}
	public Integer getShuliang() {
		return shuliang;
	}
	public void setShuliang(Integer shuliang) {
		this.shuliang = shuliang;
	}
	public Dingdan getDingdan() {
		return dingdan;
	}
	public void setDingdan(Dingdan dingdan) {
		this.dingdan = dingdan;
	}
	
	public Dingdan_chanpin(Integer id, Dingdan dingdan, Chanpin chanpin, Integer shuliang) {
		super(id);
		this.dingdan = dingdan;
		this.chanpin = chanpin;
		this.shuliang = shuliang;
	}
	public Dingdan_chanpin() {
		super();
	}
	
}