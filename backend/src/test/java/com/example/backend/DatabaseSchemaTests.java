package com.example.backend;

import static org.assertj.core.api.Assertions.assertThat;

import com.example.backend.entity.Purchase;
import com.example.backend.repository.PurchaseRepository;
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
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Transactional
class DatabaseSchemaTests {

	@Autowired
	private DataSource dataSource;

	@Autowired
	private PurchaseRepository purchaseRepository;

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
	void canPersistAndQueryPurchase() {
		Purchase purchase = new Purchase();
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

		Purchase saved = purchaseRepository.save(purchase);

		assertThat(saved.getId()).isNotNull();
		assertThat(saved.getSold()).isFalse();
		assertThat(purchaseRepository.findByAsin("B000000001")).hasSize(1);
		assertThat(purchaseRepository.findBySku("NK-FM2-001")).hasSize(1);
	}
}
