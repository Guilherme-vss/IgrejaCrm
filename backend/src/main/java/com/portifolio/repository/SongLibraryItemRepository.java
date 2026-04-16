package com.portifolio.repository;

import com.portifolio.model.SongLibraryItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SongLibraryItemRepository extends JpaRepository<SongLibraryItem, Long> {
    List<SongLibraryItem> findAllByOrderByCreatedAtDesc();

    boolean existsByTitleIgnoreCaseAndVersionIgnoreCase(String title, String version);

    boolean existsByTitleIgnoreCaseAndVersionIgnoreCaseAndIdNot(String title, String version, Long id);
}
