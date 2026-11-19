package com.healthapp.config;

import java.io.IOException;

import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.Resource;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.resource.PathResourceResolver;

/**
 * Serves the bundled Angular app (copied into classpath:/static by the Maven build).
 *   - an existing file (main-*.js, chunk-*.js, styles-*.css, images…) is returned as-is
 *   - any other extension-less path outside /api returns index.html, so Angular's router handles deep links and refreshes
 *   - unknown /api paths and missing files (anything with an extension) get no fallback and stay a 404
 * Controllers are matched before this handler, so the REST API is unaffected.
 * Boot's default "/**" static mapping is turned off (spring.web.resources.add-mappings=false) so this one is the only one.
 */
@Configuration
public class SpaWebConfig implements WebMvcConfigurer {

    private static final String STATIC = "classpath:/static/";
    private static final Resource INDEX = new ClassPathResource("static/index.html");

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/**")
            .addResourceLocations(STATIC)
            .resourceChain(true)
            .addResolver(new PathResourceResolver() {
                @Override
                protected Resource getResource(String resourcePath, Resource location) throws IOException {
                    Resource file = super.getResource(resourcePath, location);
                    if (file != null) return file;
                    if (resourcePath.startsWith("api/") || resourcePath.equals("api")) return null;
                    // A missing file (e.g. an old chunk-*.js after a redeploy) must 404, not come back as HTML.
                    String lastSegment = resourcePath.substring(resourcePath.lastIndexOf('/') + 1);
                    if (lastSegment.contains(".")) return null;
                    return INDEX.exists() ? INDEX : null;
                }
            });
    }
}
