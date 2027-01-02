package com.highspeedloan.backend.customer;

import jakarta.persistence.*;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/admin/customers/{id}/photo")
@PreAuthorize("hasAnyRole('OWNER','STAFF')")
class CustomerPhotoController {
    private final CustomerPhotos photos;
    private final EntityManager db;

    CustomerPhotoController(CustomerPhotos photos, EntityManager db) {
        this.photos = photos;
        this.db = db;
    }

    @GetMapping
    @Transactional
    public ResponseEntity<byte[]> download(@PathVariable String id) {
        var customer = db.find(Customer.class, id, LockModeType.PESSIMISTIC_READ);
        if (customer == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Customer not found");
        try {
            var bytes = java.nio.file.Files.readAllBytes(photos.path(customer.photoKey));
            return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                    .contentType(MediaType.parseMediaType(customer.photoContentType)).body(bytes);
        } catch (java.nio.file.NoSuchFileException ex) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Photo not found");
        } catch (java.io.IOException ex) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Cannot read photograph");
        }
    }

    @Transactional
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public CustomerResponses.Identity upload(@PathVariable String id, @RequestParam("file") MultipartFile file) {
        var customer = db.find(Customer.class, id, LockModeType.PESSIMISTIC_WRITE);
        if (customer == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Customer not found");
        String previous = customer.photoKey;
        var photo = photos.save(file);
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int status) {
                if (status == STATUS_COMMITTED) photos.remove(previous);
                if (status == STATUS_ROLLED_BACK) photos.remove(photo.key());
            }
        });
        customer.photoKey = photo.key();
        customer.photoContentType = photo.type();
        return CustomerResponses.identity(customer);
    }
}
