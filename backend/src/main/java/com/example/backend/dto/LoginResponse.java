package com.example.backend.dto;

public record LoginResponse(
		Long id,
		String username,
		String email,
		String displayName,
		String role) {
}
