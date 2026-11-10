package com.healthapp.catalog;

import java.util.List;

/** A named group of measured parameters, stored as JSON on {@link CatalogItem}. */
public record ParameterGroup(String name, List<String> parameters) {}
