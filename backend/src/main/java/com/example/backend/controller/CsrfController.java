package com.example.backend.controller;

import java.util.Map;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/csrf")
public class CsrfController {

	@GetMapping
	public Map<String, String> csrf(CsrfToken csrfToken) {
		return Map.of(
				"headerName", csrfToken.getHeaderName(),
				"parameterName", csrfToken.getParameterName(),
				"token", csrfToken.getToken());
	}
}
