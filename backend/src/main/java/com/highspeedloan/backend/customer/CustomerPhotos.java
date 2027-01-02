package com.highspeedloan.backend.customer;

import java.io.*;
import java.nio.file.*;
import java.util.*;
import javax.imageio.ImageIO;
import javax.imageio.stream.MemoryCacheImageInputStream;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.PropertySource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Component
@PropertySource("classpath:customer-upload.properties")
class CustomerPhotos {
    private static final long MAX_BYTES = 5L * 1024 * 1024;
    private final Path root;

    CustomerPhotos(@Value("${customer.photo-dir:${user.home}/.highway-loan/photos}") String directory) {
        root = Path.of(directory).toAbsolutePath().normalize();
    }

    record Photo(String key, String type) {}

    private ResponseStatusException invalid() {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, "Expected a valid JPEG or PNG photograph");
    }

    private void validate(MultipartFile file) {
        if (file.getSize() > MAX_BYTES)
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "Photo exceeds 5 MB");
        if (file.isEmpty()) throw invalid();
        try (var input = file.getInputStream(); var stream = new MemoryCacheImageInputStream(input)) {
            var readers = ImageIO.getImageReaders(stream);
            if (!readers.hasNext()) throw invalid();
            var reader = readers.next();
            try {
                String type = "image/" + reader.getFormatName().toLowerCase(Locale.ROOT);
                if (!(type.equals("image/jpeg") || type.equals("image/png")) || !type.equals(file.getContentType()))
                    throw invalid();
                reader.setInput(stream);
                if ((long) reader.getWidth(0) * reader.getHeight(0) > 20_000_000)
                    throw invalid();
                reader.read(0);
            } finally {
                reader.dispose();
            }
        } catch (IOException | IllegalArgumentException ex) {
            throw invalid();
        }
    }

    Photo save(MultipartFile file) {
        validate(file);
        String key = UUID.randomUUID().toString();
        try {
            Files.createDirectories(root);
            Files.write(root.resolve(key), file.getBytes(), StandardOpenOption.CREATE_NEW);
            return new Photo(key, file.getContentType());
        } catch (IOException ex) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Cannot store photograph");
        }
    }

    Path path(String key) {
        if (key == null || !key.matches("[0-9a-f-]{36}"))
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Photo not found");
        return root.resolve(key);
    }

    void remove(String key) {
        if (key == null) return;
        try {
            Files.deleteIfExists(path(key));
        } catch (IOException ex) {
            System.getLogger(CustomerPhotos.class.getName()).log(System.Logger.Level.WARNING,
                    "Customer photo cleanup failed");
        }
    }
}
