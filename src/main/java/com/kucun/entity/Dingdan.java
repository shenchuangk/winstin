package com.kucun.entity;

import java.util.ArrayList;
import java.util.Date;
import java.util.List;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import com.fasterxml.jackson.databind.annotation.JsonSerialize;
import com.kucun.dto.FullEntitySerializer;
import com.kucun.dto.validation.UniqueEntity;

/**
 * 订单
 * @author Administrator
 *
 */

@Entity
@Table(name="dingdan", uniqueConstraints = {
    @UniqueConstraint(columnNames = "number")
    		})
@UniqueEntity(
    repositoryName = "dingdan",
    fields = {"number"},
    message = "该订单已存在"
)
@JsonSerialize(using = FullEntitySerializer.class) 
public class Dingdan extends EntityBasis{

//订单号
private String number;


private Date xiadan;
private Date jiaohuo;

@OneToMany(
        mappedBy = "dingdan",
        cascade = CascadeType.ALL,
        fetch = FetchType.LAZY,
        orphanRemoval = true
    )

private List<Dingdan_chanpin> dingdan_chanpin=new ArrayList<>();




public Date getXiadan() {
	return xiadan;
}
public void setXiadan(Date xiadan) {
	this.xiadan = xiadan;
}
public Date getJiaohuo() {
	return jiaohuo;
}
public void setJiaohuo(Date jiaohuo) {
	this.jiaohuo = jiaohuo;
}

public List<Dingdan_chanpin> getDingdan_chanpin() {
	return dingdan_chanpin;
}
public void setDingdan_chanpin(List<Dingdan_chanpin> dingdan_chanpins) {
	this.dingdan_chanpin = dingdan_chanpins;
}

public String getNumber() {
	return number;
}
public void setNumber(String number) {
	this.number = number;
}
public Dingdan(Integer id, String number) {
	super(id);

	this.number = number;
}
public Dingdan() {
	super();
	// TODO Auto-generated constructor stub
}


}