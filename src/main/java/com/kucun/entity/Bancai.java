package com.kucun.entity;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import com.fasterxml.jackson.databind.annotation.JsonSerialize;
import com.kucun.dto.FullEntitySerializer;
import com.kucun.dto.validation.UniqueEntity;

/**
 * 板材
 * @author Administrator
 *
 */
@Entity
@Table(name="bancai", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"houdu", "caizhi_id", "mupi1_id", "mupi2_id"})
})
@JsonSerialize(using = FullEntitySerializer.class) 
@UniqueEntity(
    repositoryName = "bancai",
    fields = {"houdu", "caizhi", "mupi1", "mupi2"},
    message = "板材组合已存在"
)
public class Bancai extends EntityBasis {

	@ManyToOne( fetch = FetchType.LAZY)
    @JoinColumn(name = "caizhi_id") //

   private Caizhi caizhi;
	@ManyToOne( fetch = FetchType.LAZY)
    @JoinColumn(name = "mupi1_id") 
	
   private Mupi mupi1;
	@ManyToOne( fetch = FetchType.LAZY)
    @JoinColumn(name = "mupi2_id") 

   private Mupi mupi2;
	
   @Column(nullable=false)
   private Double houdu;
   
   @OneToOne(
        cascade = CascadeType.ALL, 
        orphanRemoval = true, // 添加此配置
        fetch = FetchType.LAZY
    )
 @JoinColumn(name = "kucun_id", referencedColumnName = "id")
   private Kucun kucun;
   
   
public Kucun getKucun() {
	return kucun;
}
public void setKucun(Kucun kucun) {
	this.kucun = kucun;
}

public Caizhi getCaizhi() {
	return caizhi;
}
public void setCaizhi(Caizhi caizhi) {
	this.caizhi = caizhi;
}
public Mupi getMupi1() {
	return mupi1;
}
public void setMupi1(Mupi mupi1) {
	this.mupi1 = mupi1;
}
public Mupi getMupi2() {
	return mupi2;
}
public void setMupi2(Mupi mupi2) {
	this.mupi2 = mupi2;
}
public Double getHoudu() {
	return houdu;
}
public void setHoudu(Double houdu) {
	this.houdu = houdu;
}

public Bancai(Integer id, Caizhi caizhi, Mupi mupi1, Mupi mupi2, Double houdu) {
	super( id);
		this.caizhi = caizhi;
	this.mupi1 = mupi1;
	this.mupi2 = mupi2;
	this.houdu = houdu;
}
public Bancai() {
	super();
}

}