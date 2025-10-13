package com.kucun.entity;

import java.util.ArrayList;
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
 * 产品类
 * @author Administrator
 *
 */
@Entity
@Table(name="chanpin", uniqueConstraints = {
    @UniqueConstraint(columnNames = "bianhao")
    		})
@JsonSerialize(using = FullEntitySerializer.class) 
@UniqueEntity(
    repositoryName = "chanpin",
    fields = {"bianhao"},
    message = "该产品已存在"
)
public class Chanpin extends EntityBasis {

	 // 关联订单产品
    @OneToMany(
        mappedBy = "chanpin", 
        cascade = CascadeType.ALL, 
        fetch = FetchType.LAZY
    )
private List<Dingdan_chanpin> dingdan_chanpin=new ArrayList<>();
private String bianhao;

@OneToMany(
        mappedBy = "chanpin", 
        cascade = CascadeType.ALL, 
        fetch = FetchType.LAZY,
        orphanRemoval = true
    )
private List<Chanpin_zujian> chanpin_zujian;

public List<Dingdan_chanpin> getDingdan_chanpin() {
	return dingdan_chanpin;
}

public void setDingdan_chanpin(List<Dingdan_chanpin> dingdan_chanpin) {
	this.dingdan_chanpin = dingdan_chanpin;
}

public String getBianhao() {
	return bianhao;
}

public void setBianhao(String bianhao) {
	this.bianhao = bianhao;
}

public List<Chanpin_zujian> getChanpin_zujian() {
	return chanpin_zujian;
}

public void setChanpin_zujian(List<Chanpin_zujian> chanpin_zujian) {
	this.chanpin_zujian = chanpin_zujian;
}

public Chanpin(Integer id, String bianhao) {
	super(id);
	this.bianhao = bianhao;
}

public Chanpin() {
	super();
}

}