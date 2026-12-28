package com.example.backend.repository;

import com.example.backend.entity.Purchase;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PurchaseRepository extends JpaRepository<Purchase, Long> {

	List<Purchase> findAllByOrderByPurchaseDateDescIdDesc();

	@Query("SELECT p FROM Purchase p WHERE p.user.id = :userId ORDER BY p.purchaseDate DESC, p.id DESC")
	List<Purchase> findByUserIdOrderByPurchaseDateDescIdDesc(@Param("userId") Long userId);

	List<Purchase> findByPurchaseDateBetweenOrderByPurchaseDateDescIdDesc(LocalDate start, LocalDate end);

	List<Purchase> findBySoldOrderByPurchaseDateDescIdDesc(Boolean sold);

	@Query("""
			SELECT p FROM Purchase p
			WHERE (:start IS NULL OR p.purchaseDate >= :start)
			  AND (:end IS NULL OR p.purchaseDate <= :end)
			  AND (:keyword IS NULL OR :keyword = '' OR
			       LOWER(p.itemName) LIKE LOWER(CONCAT('%', :keyword, '%')) OR
			       LOWER(COALESCE(p.brand, '')) LIKE LOWER(CONCAT('%', :keyword, '%')) OR
			       LOWER(COALESCE(p.supplier, '')) LIKE LOWER(CONCAT('%', :keyword, '%')) OR
			       LOWER(COALESCE(p.asin, '')) LIKE LOWER(CONCAT('%', :keyword, '%')) OR
			       LOWER(COALESCE(p.sku, '')) LIKE LOWER(CONCAT('%', :keyword, '%')) OR
			       LOWER(COALESCE(p.memo, '')) LIKE LOWER(CONCAT('%', :keyword, '%')) OR
			       LOWER(COALESCE(p.kitamuraOther, '')) LIKE LOWER(CONCAT('%', :keyword, '%')))
			ORDER BY p.purchaseDate DESC, p.id DESC
			""")
	List<Purchase> search(
			@Param("start") LocalDate start,
			@Param("end") LocalDate end,
			@Param("keyword") String keyword);

	List<Purchase> findByAsin(String asin);

	List<Purchase> findBySku(String sku);

	boolean existsBySku(String sku);

	boolean existsBySkuAndIdNot(String sku, Long id);
}
