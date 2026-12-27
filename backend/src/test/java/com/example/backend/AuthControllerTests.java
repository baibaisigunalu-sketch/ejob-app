package com.example.backend;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.example.backend.controller.AuthController;
import com.example.backend.dto.LoginRequest;
import com.example.backend.dto.LoginResponse;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@SpringBootTest
@Transactional
class AuthControllerTests {

	@Autowired
	private AuthController authController;

	@Test
	void loginMeAndLogoutLifecycleWorks() {
		MockHttpServletRequest request = new MockHttpServletRequest();

		assertThatThrownBy(() -> authController.me(request))
				.isInstanceOf(ResponseStatusException.class)
				.extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
				.isEqualTo(HttpStatus.UNAUTHORIZED);

		LoginResponse admin = authController.login(new LoginRequest("admin", "admin1234"), request);
		assertThat(admin.username()).isEqualTo("admin");
		assertThat(admin.role()).isEqualTo("ADMIN");

		LoginResponse me = authController.me(request);
		assertThat(me.username()).isEqualTo("admin");

		authController.logout(request);
		assertThatThrownBy(() -> authController.me(request))
				.isInstanceOf(ResponseStatusException.class)
				.extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
				.isEqualTo(HttpStatus.UNAUTHORIZED);

		MockHttpServletRequest demoReq = new MockHttpServletRequest();
		LoginResponse demo = authController.login(new LoginRequest("demo@ejob-app.local", "demo1234"), demoReq);
		assertThat(demo.username()).isEqualTo("demo");
		assertThat(demo.role()).isEqualTo("USER");
	}

	@Test
	void loginRejectsWrongPasswordWithUnauthorized() {
		MockHttpServletRequest request = new MockHttpServletRequest();
		assertThatThrownBy(() -> authController.login(new LoginRequest("admin", "wrongpass"), request))
				.isInstanceOf(ResponseStatusException.class)
				.extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
				.isEqualTo(HttpStatus.UNAUTHORIZED);
	}
}
