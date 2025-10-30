package com.kucun.entity;

import java.util.Date;

import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.JoinColumn;
import javax.persistence.ManyToOne;
import javax.persistence.Table;

import com.fasterxml.jackson.databind.annotation.JsonSerialize;
import com.kucun.dto.FullEntitySerializer;

@Entity
@Table(name = "jinhuo")
@JsonSerialize(using = FullEntitySerializer.class)
public class Jinhuo extends EntityBasis {

	@ManyToOne
	@JoinColumn(name = "dingdan_bancai_id", nullable = false)
	private Dingdan_bancai dingdan_bancai;

	@Column(nullable = false)
	private Integer shuliang;
	@Column(nullable = false)
	private Date date;
	@ManyToOne
	@JoinColumn(name = "user_id", nullable = false)
	private User user;

	private String text = "";

	@Column(nullable = false)
	private Integer theTypeOfOperation;

	public Dingdan_bancai getDingdan_bancai() {
		return dingdan_bancai;
	}

	public void setDingdan_bancai(Dingdan_bancai dingdan_bancai) {
		this.dingdan_bancai = dingdan_bancai;
	}

	public Integer getShuliang() {
		return shuliang;
	}

	public void setShuliang(Integer shuliang) {
		this.shuliang = shuliang;
	}

	public Date getDate() {
		return date;
	}

	public void setDate(Date date) {
		this.date = date;
	}

	public User getUser() {
		return user;
	}

	public void setUser(User user) {
		this.user = user;
	}

	public Jinhuo(Integer id, Dingdan_bancai dingdan_bancai, Integer shuliang, Date date, User user) {
		super(id);

		this.dingdan_bancai = dingdan_bancai;
		this.shuliang = shuliang;
		this.date = date;
		this.user = user;
	}

	public Jinhuo() {
		super();
		// TODO Auto-generated constructor stub
	}

	public String getText() {
		return text;
	}

	public void setText(String text) {
		this.text = text;
	}

	public Integer getTheTypeOfOperation() {
		return theTypeOfOperation;
	}

	public void setTheTypeOfOperation(Integer theTypeOfOperation) {
		this.theTypeOfOperation = theTypeOfOperation;
	}

	/**
	 * 获取操作类型枚举
	 * 
	 * @return 操作类型枚举，如果代码无效则返回null
	 */
	public OperationType getOperationType() {
		return OperationType.fromCode(theTypeOfOperation);
	}

	/**
	 * 设置操作类型枚举
	 * 
	 * @param operationType 操作类型枚举
	 */
	public void setOperationType(OperationType operationType) {
		this.theTypeOfOperation = operationType != null ? operationType.getCode() : null;
	}

}