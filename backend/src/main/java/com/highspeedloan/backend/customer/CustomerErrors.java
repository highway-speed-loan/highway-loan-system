package com.highspeedloan.backend.customer;

import java.time.Instant;
import java.util.Map;
import org.springframework.core.annotation.Order;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@Order(0)
@RestControllerAdvice(basePackageClasses = CustomerInput.class)
class CustomerErrors {
    @ExceptionHandler({org.springframework.http.converter.HttpMessageNotReadableException.class,
            org.springframework.web.multipart.support.MissingServletRequestPartException.class})
    ResponseEntity<?> malformed() {
        return error(new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid request body or missing file"));
    }

    @ExceptionHandler(org.springframework.web.multipart.MaxUploadSizeExceededException.class)
    ResponseEntity<?> oversized() {
        return error(new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "Photo exceeds 5 MB"));
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    ResponseEntity<?> conflict() {
        return error(new ResponseStatusException(HttpStatus.CONFLICT, "Customer record conflicts with existing data"));
    }

    @ExceptionHandler(ResponseStatusException.class)
    ResponseEntity<?> error(ResponseStatusException ex) {
        var status = HttpStatus.valueOf(ex.getStatusCode().value());
        return ResponseEntity.status(status).body(Map.of("status", status.value(),
                "error", status.getReasonPhrase(), "message", ex.getReason(),
                "timestamp", Instant.now(), "fieldErrors", Map.of()));
    }
}
