package com.kucun.entity;

import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.FetchType;
import javax.persistence.JoinColumn;
import javax.persistence.ManyToOne;
import javax.persistence.Table;
import javax.persistence.UniqueConstraint;

import com.fasterxml.jackson.databind.annotation.JsonSerialize;
import com.kucun.dto.FullEntitySerializer;
import com.kucun.dto.validation.UniqueEntity;

/**
 * 产品组件关联类
 * @author Administrator
 *
 */
@Entity
@Table(name="chanpin_zujian", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"chanpin_id", "zujian_id"})
})
@JsonSerialize(using = FullEntitySerializer.class) 
@UniqueEntity(
    repositoryName = "chanpin_zujian",
    fields = { "chanpin", "zujian"},
    message = "产品下已有该组件"
)
public class Chanpin_zujian extends EntityBasis {

	// 关联到产品
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "chanpin_id")
	private Chanpin chanpin;
	
    // 关联到组件
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "zujian_id")
	private Zujian zujian;
	
    // 关联到板材
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "bancai_id")
	private Bancai bancai;
	
    //一张板材生产多少组件
	@Column(nullable=false)
	private Double one_howmany;
	
	//生产多少组件
	@Column(nullable=false)
	private Double zujianshu;
	
	public Chanpin_zujian() {
		super();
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
	
	public Double getOne_howmany() {
		return one_howmany;
	}
	
	public void setOne_howmany(Double one_howmany) {
		this.one_howmany = one_howmany;
	}
	
	public Double getZujianshu() {
		return zujianshu;
	}
	
	public void setZujianshu(Double zujianshu) {
		this.zujianshu = zujianshu;
	}
}