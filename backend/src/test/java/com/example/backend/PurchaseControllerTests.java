package com.example.backend;

import static org.assertj.core.api.Assertions.assertThat;

import com.example.backend.controller.PurchaseController;
import com.example.backend.controller.PurchaseController.PurchaseRequest;
import com.example.backend.controller.PurchaseController.QuantityRequest;
import com.example.backend.entity.Purchase;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Transactional
class PurchaseControllerTests {

	@Autowired
	private PurchaseController purchaseController;

	@Test
	void supportsMonthlyYearlyFilteringSoldToggleAndQuantityAdjustment() {
		Purchase created = purchaseController.create(new PurchaseRequest(
				LocalDate.of(2026, 8, 15),
				"カメラのキタムラ",
				"Sony",
				"Sony Planar T* FE 50mm",
				3,
				85000,
				new BigDecimal("790.00"),
				"B09TEST001",
				"SN-50-TEST",
				"https://www.amazon.com/dp/B09TEST001",
				"https://www.amazon.co.jp/dp/B09TEST001",
				"https://shop.kitamura.jp/",
				"テスト用在庫",
				false));

		List<Purchase> august2026 = purchaseController.list(2026, 8, null);
		assertThat(august2026).extracting(Purchase::getId).contains(created.getId());

		List<Purchase> year2026 = purchaseController.list(2026, null, "B09TEST001");
		assertThat(year2026).hasSize(1);

		List<Purchase> year2025 = purchaseController.list(2025, null, "B09TEST001");
		assertThat(year2025).isEmpty();

		Purchase decremented = purchaseController.adjustQuantity(created.getId(), new QuantityRequest(-1, null));
		assertThat(decremented.getQuantity()).isEqualTo(2);
		assertThat(decremented.getSold()).isFalse();

		Purchase incremented = purchaseController.adjustQuantity(created.getId(), new QuantityRequest(1, null));
		assertThat(incremented.getQuantity()).isEqualTo(3);

		Purchase sold = purchaseController.toggleSold(created.getId(), null);
		assertThat(sold.getSold()).isTrue();

		Purchase unsold = purchaseController.toggleSold(created.getId(), null);
		assertThat(unsold.getSold()).isFalse();
	}
}
