package com.example.backend;

import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class PurchaseApiHttpTests {

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private ObjectMapper objectMapper;

	@Test
	void fullCrudLifecycleOverHttp() throws Exception {
		// 1. 取得 (GET /api/purchases)
		mockMvc.perform(get("/api/purchases").param("year", "2026").param("month", "12"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(greaterThanOrEqualTo(4))));

		// 2. 登録 (POST /api/purchases)
		String createBody = """
				{
				  "purchaseDate": "2026-12-27",
				  "supplier": "カメラのキタムラ",
				  "brand": "Leica",
				  "itemName": "Leica M3 Double Stroke",
				  "quantity": 2,
				  "purchasePriceJpy": 220000,
				  "expectedSalePriceUsd": 2150.00,
				  "asin": "B00004HTTP",
				  "sku": "LC-M3-HTTP-01",
				  "productUrlUs": "https://www.amazon.com/dp/B00004HTTP",
				  "productUrlJp": "https://www.amazon.co.jp/dp/B00004HTTP",
				  "kitamuraOther": "https://shop.kitamura.jp/",
				  "memo": "HTTP CRUD テスト",
				  "sold": false
				}
				""";

		MvcResult createdResult = mockMvc.perform(post("/api/purchases")
						.contentType(MediaType.APPLICATION_JSON)
						.content(createBody))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.id").isNumber())
				.andExpect(jsonPath("$.itemName").value("Leica M3 Double Stroke"))
				.andExpect(jsonPath("$.quantity").value(2))
				.andExpect(jsonPath("$.sold").value(false))
				.andReturn();

		long createdId = objectMapper.readTree(createdResult.getResponse().getContentAsString())
				.get("id").asLong();

		// 3. 単体取得 (GET /api/purchases/{id})
		mockMvc.perform(get("/api/purchases/{id}", createdId))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.sku").value("LC-M3-HTTP-01"));

		// 4. 更新 (PUT /api/purchases/{id})
		String updateBody = """
				{
				  "purchaseDate": "2026-12-27",
				  "supplier": "マップカメラ",
				  "brand": "Leica",
				  "itemName": "Leica M3 Double Stroke (OH済)",
				  "quantity": 2,
				  "purchasePriceJpy": 230000,
				  "expectedSalePriceUsd": 2300.00,
				  "asin": "B00004HTTP",
				  "sku": "LC-M3-HTTP-01",
				  "productUrlUs": "https://www.amazon.com/dp/B00004HTTP",
				  "productUrlJp": "https://www.amazon.co.jp/dp/B00004HTTP",
				  "kitamuraOther": "マップカメラ",
				  "memo": "オーバーホール済",
				  "sold": false
				}
				""";

		mockMvc.perform(put("/api/purchases/{id}", createdId)
						.contentType(MediaType.APPLICATION_JSON)
						.content(updateBody))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.supplier").value("マップカメラ"))
				.andExpect(jsonPath("$.purchasePriceJpy").value(230000));

		// 5. 在庫増減 (PATCH /api/purchases/{id}/quantity) & 販売済切替 (PATCH /api/purchases/{id}/sold)
		mockMvc.perform(patch("/api/purchases/{id}/quantity", createdId)
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"delta\": -1}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.quantity").value(1));

		mockMvc.perform(patch("/api/purchases/{id}/sold", createdId)
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"sold\": true}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.sold").value(true));

		// 6. 削除 (DELETE /api/purchases/{id}) & 削除後 404 確認
		mockMvc.perform(delete("/api/purchases/{id}", createdId))
				.andExpect(status().isNoContent());

		mockMvc.perform(get("/api/purchases/{id}", createdId))
				.andExpect(status().isNotFound());
	}

	@Test
	void validationAndAuthEndpointsWorkOverHttp() throws Exception {
		// 不正入力 -> 400 Bad Request
		mockMvc.perform(post("/api/purchases")
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"purchaseDate\":\"2026-12-27\",\"itemName\":\"\",\"purchasePriceJpy\":-100}"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").isNotEmpty());

		// ログイン成功 -> 200 OK
		mockMvc.perform(post("/api/auth/login")
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"username\":\"admin\",\"password\":\"admin1234\"}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.username").value("admin"))
				.andExpect(jsonPath("$.role").value("ADMIN"));

		// ログイン失敗 -> 401 Unauthorized
		mockMvc.perform(post("/api/auth/login")
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"username\":\"admin\",\"password\":\"wrong\"}"))
				.andExpect(status().isUnauthorized());
	}
}
