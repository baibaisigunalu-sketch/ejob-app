package com.example.backend.repository;

import com.example.backend.entity.Purchase;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PurchaseRepository extends JpaRepository<Purchase, Long> {
	List<Purchase> findAllByOrderByPurchaseDateDescIdDesc();

	List<Purchase> findByPurchaseDateBetweenOrderByPurchaseDateDescIdDesc(LocalDate start, LocalDate end);

	List<Purchase> findByAsin(String asin);

	List<Purchase> findBySku(String sku);
}
