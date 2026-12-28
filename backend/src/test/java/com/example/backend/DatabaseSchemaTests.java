package com.example.backend;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.example.backend.entity.Purchase;
import com.example.backend.entity.User;
import com.example.backend.repository.PurchaseRepository;
import com.example.backend.repository.UserRepository;
import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.Set;
import javax.sql.DataSource;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Transactional
class DatabaseSchemaTests {

	@Autowired
	private DataSource dataSource;

	@Autowired
	private PurchaseRepository purchaseRepository;

	@Autowired
	private UserRepository userRepository;

	@Test
	void purchasesTableAndAllRequestedColumnsExistInH2() throws Exception {
		Set<String> columns = new HashSet<>();
		try (Connection conn = dataSource.getConnection();
				PreparedStatement ps = conn.prepareStatement(
						"SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS "
								+ "WHERE TABLE_SCHEMA = 'PUBLIC' AND TABLE_NAME = 'PURCHASES'")) {
			try (ResultSet rs = ps.executeQuery()) {
				while (rs.next()) {
					columns.add(rs.getString("COLUMN_NAME"));
				}
			}
		}

		assertThat(columns).containsExactlyInAnyOrder(
				"ID",
				"USER_ID",
				"PURCHASE_DATE",
				"SUPPLIER",
				"BRAND",
				"ITEM_NAME",
				"QUANTITY",
				"PURCHASE_PRICE_JPY",
				"EXPECTED_SALE_PRICE_USD",
				"ASIN",
				"SKU",
				"PRODUCT_URL_US",
				"PRODUCT_URL_JP",
				"KITAMURA_OTHER",
				"MEMO",
				"SOLD",
				"CREATED_AT",
				"UPDATED_AT");
	}

	@Test
	void databaseConstraintsIncludingForeignKeyExistInH2() throws Exception {
		Set<String> constraints = new HashSet<>();
		try (Connection conn = dataSource.getConnection();
				PreparedStatement ps = conn.prepareStatement(
						"SELECT CONSTRAINT_NAME FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS "
								+ "WHERE TABLE_SCHEMA = 'PUBLIC' AND TABLE_NAME = 'PURCHASES'")) {
			try (ResultSet rs = ps.executeQuery()) {
				while (rs.next()) {
					constraints.add(rs.getString("CONSTRAINT_NAME"));
				}
			}
		}

		assertThat(constraints).contains(
				"PK_PURCHASES",
				"FK_PURCHASES_USER",
				"UQ_PURCHASES_SKU",
				"CK_PURCHASES_ITEM_NAME_NOT_BLANK",
				"CK_PURCHASES_QUANTITY_NON_NEGATIVE",
				"CK_PURCHASES_PRICE_JPY_NON_NEGATIVE",
				"CK_PURCHASES_EXPECTED_USD_NON_NEGATIVE",
				"CK_PURCHASES_ASIN_FORMAT");
	}

	@Test
	void canPersistAndQueryPurchaseWithUserRelation() {
		User admin = userRepository.findByUsername("admin").orElseThrow();

		Purchase purchase = new Purchase();
		purchase.setUser(admin);
		purchase.setPurchaseDate(LocalDate.of(2026, 12, 27));
		purchase.setSupplier("カメラのキタムラ");
		purchase.setBrand("Nikon");
		purchase.setItemName("Nikon FM2 フィルムカメラ");
		purchase.setQuantity(2);
		purchase.setPurchasePriceJpy(25000);
		purchase.setExpectedSalePriceUsd(new BigDecimal("320.00"));
		purchase.setAsin("B000000001");
		purchase.setSku("NK-FM2-001");
		purchase.setProductUrlUs("https://www.amazon.com/dp/B000000001");
		purchase.setProductUrlJp("https://www.amazon.co.jp/dp/B000000001");
		purchase.setKitamuraOther("https://shop.kitamura.jp/ec/used/123456");
		purchase.setMemo("ファインダー良好・モルト交換済み");

		Purchase saved = purchaseRepository.saveAndFlush(purchase);

		assertThat(saved.getId()).isNotNull();
		assertThat(saved.getUserId()).isEqualTo(admin.getId());
		assertThat(saved.getOwnerName()).isEqualTo("管理者ユーザー");
		assertThat(saved.getSold()).isFalse();
		assertThat(purchaseRepository.findByAsin("B000000001")).hasSize(1);
		assertThat(purchaseRepository.findBySku("NK-FM2-001")).hasSize(1);
	}

	@Test
	void foreignKeyConstraintRejectsNullUser() {
		Purchase noUser = basePurchase("SKU-NOUSER-001");
		noUser.setUser(null);
		assertThatThrownBy(() -> purchaseRepository.saveAndFlush(noUser))
				.isInstanceOf(DataIntegrityViolationException.class);
	}

	@Test
	void uniqueSkuConstraintRejectsDuplicatesButAllowsMultipleNulls() {
		Purchase first = basePurchase("SKU-UNIQ-001");
		purchaseRepository.saveAndFlush(first);

		Purchase duplicate = basePurchase("SKU-UNIQ-001");
		assertThatThrownBy(() -> purchaseRepository.saveAndFlush(duplicate))
				.isInstanceOf(DataIntegrityViolationException.class);
	}

	@Test
	void multipleNullSkusAreAllowed() {
		Purchase first = basePurchase(null);
		Purchase second = basePurchase(null);
		purchaseRepository.saveAndFlush(first);
		purchaseRepository.saveAndFlush(second);
		assertThat(first.getId()).isNotEqualTo(second.getId());
	}

	@Test
	void checkConstraintsRejectNegativeQuantityAndInvalidAsin() {
		Purchase negativeQty = basePurchase("SKU-NEG-001");
		negativeQty.setQuantity(-1);
		assertThatThrownBy(() -> purchaseRepository.saveAndFlush(negativeQty))
				.isInstanceOf(DataIntegrityViolationException.class);
	}

	@Test
	void checkConstraintRejectsInvalidAsinFormat() {
		Purchase badAsin = basePurchase("SKU-ASIN-001");
		badAsin.setAsin("INVALID");
		assertThatThrownBy(() -> purchaseRepository.saveAndFlush(badAsin))
				.isInstanceOf(DataIntegrityViolationException.class);
	}

	@Test
	void notNullConstraintRejectsMissingItemName() {
		Purchase missingName = basePurchase("SKU-NULL-001");
		missingName.setItemName(null);
		assertThatThrownBy(() -> purchaseRepository.saveAndFlush(missingName))
				.isInstanceOf(DataIntegrityViolationException.class);
	}

	@Test
	void initialSeedDataIsLoadedWithOneToManyUserPurchaseRelation() {
		User admin = userRepository.findByUsername("admin").orElseThrow();
		User demo = userRepository.findByUsername("demo").orElseThrow();

		assertThat(admin.getRole()).isEqualTo("ADMIN");
		assertThat(admin.getEnabled()).isTrue();
		assertThat(demo.getRole()).isEqualTo("USER");
		assertThat(demo.getEnabled()).isTrue();

		var allPurchases = purchaseRepository.findAllByOrderByPurchaseDateDescIdDesc();
		assertThat(allPurchases).hasSize(10);
		assertThat(purchaseRepository.findByUserIdOrderByPurchaseDateDescIdDesc(admin.getId())).hasSize(7);
		assertThat(purchaseRepository.findByUserIdOrderByPurchaseDateDescIdDesc(demo.getId())).hasSize(3);
		assertThat(allPurchases).anyMatch(p -> Boolean.TRUE.equals(p.getSold()));
		assertThat(allPurchases).anyMatch(p -> p.getQuantity() > 1);
		assertThat(allPurchases).anyMatch(p -> p.getSku() == null);
	}

	private Purchase basePurchase(String sku) {
		User admin = userRepository.findByUsername("admin").orElseThrow();
		Purchase p = new Purchase();
		p.setUser(admin);
		p.setPurchaseDate(LocalDate.of(2026, 12, 27));
		p.setItemName("Test Camera");
		p.setQuantity(1);
		p.setPurchasePriceJpy(10000);
		p.setSku(sku);
		return p;
	}
}
