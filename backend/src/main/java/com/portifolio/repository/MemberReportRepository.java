package com.portifolio.repository;

import com.portifolio.model.MemberReport;
import com.portifolio.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface MemberReportRepository extends JpaRepository<MemberReport, Long> {

    @Query("select r from MemberReport r join fetch r.user where r.user = :user order by r.createdAt desc")
    List<MemberReport> findByUserOrderByCreatedAtDesc(@Param("user") User user);
}
