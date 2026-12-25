package com.quickeats.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties="spring.datasource.url=jdbc:h2:mem:authcheck;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
class AuthFlowTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;

    @Test void sessionLifecycle() throws Exception {
        var body = """
            {"name":"Test","email":"flow@example.test","password":"test-pass-123"}
            """;
        mvc.perform(post("/api/auth/register").contentType("application/json").content(body))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.user.role").value("CUSTOMER"));
        mvc.perform(get("/api/users")).andExpect(status().isUnauthorized());
        String response = "";
        for (int i = 0; i < 5; i++) {
            long start = System.nanoTime();
            response = mvc.perform(post("/api/auth/login").contentType("application/json").content(body))
                    .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
            System.out.println("Local H2 login ms " + (System.nanoTime()-start)/1000000);
        }
        mvc.perform(post("/api/auth/login").contentType("application/json")
                .content(body.replace("flow@", "Flow@"))).andExpect(status().isOk());
        response = mvc.perform(post("/api/auth/login").contentType("application/json").content(body))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        var auth = json.readTree(response);
        mvc.perform(post("/api/auth/login").contentType("application/json").content(body.replace("test-pass-123","wrong-test")))
                .andExpect(status().isUnauthorized());
        mvc.perform(get("/api/users").header("Authorization","Bearer " + auth.get("token").asText()))
                .andExpect(status().isForbidden());
        var refresh = json.createObjectNode().put("refreshToken",auth.get("refreshToken").asText());
        var next = mvc.perform(post("/api/auth/refresh").contentType("application/json").content(refresh.toString()))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        mvc.perform(post("/api/auth/refresh").contentType("application/json").content(refresh.toString()))
                .andExpect(status().isUnauthorized());
        refresh.put("refreshToken",json.readTree(next).get("refreshToken").asText());
        mvc.perform(post("/api/auth/logout").contentType("application/json").content(refresh.toString()))
                .andExpect(status().isOk());
        mvc.perform(post("/api/auth/refresh").contentType("application/json").content(refresh.toString()))
                .andExpect(status().isUnauthorized());
    }
}
