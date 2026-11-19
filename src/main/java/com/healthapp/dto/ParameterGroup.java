package com.healthapp.dto;

import java.util.List;

import com.healthapp.entity.CatalogItem;

/** A named group of measured parameters, stored as JSON on {@link CatalogItem}. */
public record ParameterGroup(String name, List<String> parameters) {}
