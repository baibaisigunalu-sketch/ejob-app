package com.example.backend;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.example.backend.controller.PurchaseController;
import com.example.backend.dto.PurchaseRequest;
import com.example.backend.dto.QuantityRequest;
import com.example.backend.entity.Purchase;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@SpringBootTest
@Transactional
class PurchaseControllerTests {

	@Autowired
	private PurchaseController purchaseController;

	@Test
	void supportsCrudMonthlyYearlyFilteringSoldToggleAndQuantityAdjustment() {
		MockHttpServletRequest request = new MockHttpServletRequest();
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
				false), request);

		Purchase fetched = purchaseController.getById(created.getId());
		assertThat(fetched.getItemName()).isEqualTo("Sony Planar T* FE 50mm");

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

		Purchase updated = purchaseController.update(created.getId(), new PurchaseRequest(
				LocalDate.of(2026, 8, 15),
				"マップカメラ",
				"Sony",
				"Sony Planar T* FE 50mm (更新)",
				2,
				82000,
				new BigDecimal("810.00"),
				"B09TEST001",
				"SN-50-TEST",
				"https://www.amazon.com/dp/B09TEST001",
				"https://www.amazon.co.jp/dp/B09TEST001",
				"マップカメラ",
				"更新メモ",
				false));
		assertThat(updated.getSupplier()).isEqualTo("マップカメラ");

		assertThatThrownBy(() -> purchaseController.create(new PurchaseRequest(
				LocalDate.of(2026, 8, 16),
				"別店舗",
				"Sony",
				"重複SKUテスト",
				1,
				50000,
				null,
				null,
				"SN-50-TEST",
				null,
				null,
				null,
				null,
				false), request))
				.isInstanceOf(ResponseStatusException.class)
				.extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
				.isEqualTo(HttpStatus.CONFLICT);

		purchaseController.delete(created.getId());
		assertThatThrownBy(() -> purchaseController.getById(created.getId()))
				.isInstanceOf(ResponseStatusException.class)
				.extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
				.isEqualTo(HttpStatus.NOT_FOUND);
	}
}
