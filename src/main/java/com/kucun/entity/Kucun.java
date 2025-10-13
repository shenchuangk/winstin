package com.kucun.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import com.fasterxml.jackson.databind.annotation.JsonSerialize;
import com.kucun.dto.FullEntitySerializer;
import com.kucun.dto.validation.UniqueEntity;

/**
 * 库存
 * @author Administrator
 *
 */
@Entity
@JsonSerialize(using = FullEntitySerializer.class) 

@Table(name="kucun", uniqueConstraints = {
    @UniqueConstraint(columnNames = "bancai_id")
    		})
@UniqueEntity(
    repositoryName = "kucun",
    fields = {"bancai"},
    message = "库存已存在"
)
public class Kucun extends EntityBasis{

	
	private Integer shuliang;

	
	@OneToOne(fetch = FetchType.LAZY) // 正确映射 Bancai 实体
    @JoinColumn(name = "bancai_id", referencedColumnName = "id")
	   

	private Bancai bancai;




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

public Kucun(Integer id, Bancai bancai, Integer shuliang) {
	super(id);
	
	this.bancai = bancai;
	this.shuliang = shuliang;
}

public Kucun() {
	super();
	// TODO Auto-generated constructor stub
}

}