package com.example.backend.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.www.BasicAuthenticationFilter;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.filter.OncePerRequestFilter;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

	@Bean
	SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
		http
				// CSRF 対策を無効化せず、React SPA 向けに csrf.spa() で Cookie (XSRF-TOKEN) 配布を設定
				.csrf(csrf -> csrf
						.spa()
						.ignoringRequestMatchers("/h2-console/**"))
				// 毎リクエストで遅延 CSRF トークンを解決し、XSRF-TOKEN Cookie を確実にクライアントへ配布
				.addFilterAfter(new CsrfCookieFilter(), BasicAuthenticationFilter.class)
				.headers(headers -> headers.frameOptions(frame -> frame.sameOrigin()))
				.authorizeHttpRequests(auth -> auth
						.requestMatchers("/api/**", "/actuator/health", "/h2-console/**").permitAll()
						.anyRequest().permitAll());

		return http.build();
	}

	private static final class CsrfCookieFilter extends OncePerRequestFilter {
		@Override
		protected void doFilterInternal(
				HttpServletRequest request,
				HttpServletResponse response,
				FilterChain filterChain) throws ServletException, IOException {
			CsrfToken csrfToken = (CsrfToken) request.getAttribute(CsrfToken.class.getName());
			if (csrfToken != null) {
				// DeferredCsrfToken を解決して XSRF-TOKEN Cookie を出力させる
				csrfToken.getToken();
			}
			filterChain.doFilter(request, response);
		}
	}
}
