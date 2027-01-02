package com.highspeedloan.backend.overdue.controller;

import com.highspeedloan.backend.overdue.service.MissingOverdueRecordException;
import java.time.Instant;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.security.access.AccessDeniedException;

@RestControllerAdvice(basePackages="com.highspeedloan.backend.overdue")
public class OverdueExceptionHandler {
    @ExceptionHandler(MissingOverdueRecordException.class)
    ResponseEntity<?> missing(MissingOverdueRecordException e) { return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("status",404,"error","Not Found","message",e.getMessage(),"timestamp",Instant.now())); }
    @ExceptionHandler(IllegalArgumentException.class)
    ResponseEntity<?> invalid(IllegalArgumentException e) { return ResponseEntity.badRequest().body(Map.of("status",400,"error","Bad Request","message","Invalid status, channel, or outcome","timestamp",Instant.now())); }
    @ExceptionHandler(AccessDeniedException.class)
    ResponseEntity<?> denied(AccessDeniedException e) { return ResponseEntity.status(403).body(Map.of("status",403,"error","Forbidden","message",e.getMessage(),"timestamp",Instant.now())); }
}
