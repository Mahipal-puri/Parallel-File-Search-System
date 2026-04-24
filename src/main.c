/*
 * Parallel File Search System - DFS/NFS Demonstration  
 * Uses OpenMP threads to simulate distributed file system workers
 */

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <dirent.h>
#include <sys/stat.h>
#include <omp.h>

#define MAX_LINE_LEN 4096


// Data structures
typedef struct {
    char *file;
    int line;
} Match;

typedef struct {
    Match *items;
    int size;
    int capacity;
} MatchList;

typedef struct {
    char **items;
    int size;
    int capacity;
} FileList;


// Helper functions
void init_match_list(MatchList *list) {
    list->items = NULL;
    list->size = 0;
    list->capacity = 0;
}

void free_match_list(MatchList *list) {
    if (list->items) {
        for (int i = 0; i < list->size; i++)
            free(list->items[i].file);
        free(list->items);
    }
}

void append_match(MatchList *list, const char *file, int line) {
    if (list->size == list->capacity) {
        list->capacity = list->capacity == 0 ? 16 : list->capacity * 2;
        list->items = realloc(list->items, list->capacity * sizeof(Match));
    }
    list->items[list->size].file = strdup(file);
    list->items[list->size].line = line;
    list->size++;
}

void merge_matches(MatchList *dest, MatchList *src) {
    for (int i = 0; i < src->size; i++)
        append_match(dest, src->items[i].file, src->items[i].line);
}

void init_file_list(FileList *list) {
    list->items = NULL;
    list->size = 0;
    list->capacity = 0;
}

void free_file_list(FileList *list) {
    if (list->items) {
        for (int i = 0; i < list->size; i++)
            free(list->items[i]);
        free(list->items);
    }
}

void append_file(FileList *list, const char *path) {
    if (list->size == list->capacity) {
        list->capacity = list->capacity == 0 ? 16 : list->capacity * 2;
        list->items = realloc(list->items, list->capacity * sizeof(char *));
    }
    list->items[list->size] = strdup(path);
    list->size++;
}


// Discover all files in directory  
void discover_files(const char *dir_path, FileList *files) {
    DIR *dir = opendir(dir_path);
    if (!dir) {
        printf("Cannot open directory: %s\n", dir_path);
        return;
    }

    struct dirent *entry;
    while ((entry = readdir(dir)) != NULL) {
        if (strcmp(entry->d_name, ".") == 0 || strcmp(entry->d_name, "..") == 0)
            continue;

        char full_path[4096];
        snprintf(full_path, sizeof(full_path), "%s/%s", dir_path, entry->d_name);

        struct stat st;
        if (stat(full_path, &st) == 0 && S_ISREG(st.st_mode))
            append_file(files, full_path);
    }
    closedir(dir);
}

// Sort matches by file and line number
int compare_matches(const void *a, const void *b) {
    const Match *ma = (const Match *)a;
    const Match *mb = (const Match *)b;
    int cmp = strcmp(ma->file, mb->file);
    return cmp != 0 ? cmp : (ma->line - mb->line);
}

// Search a file and collect matches
void search_file(const char *file_path, const char *keyword, MatchList *matches) {
    FILE *file = fopen(file_path, "r");
    if (!file) return;

    char line_buffer[MAX_LINE_LEN];
    int line_number = 0;

    while (fgets(line_buffer, sizeof(line_buffer), file)) {
        line_number++;
        if (strstr(line_buffer, keyword))
            append_match(matches, file_path, line_number);
    }
    fclose(file);
}

// Entry point
int main(int argc, char **argv) {
    if (argc < 3 || argc > 4) {
        printf("Usage: %s <folder> <keyword> [threads]\n", argv[0]);
        return 1;
    }

    const char *folder = argv[1];
    const char *keyword = argv[2];
    int num_threads = (argc == 4) ? atoi(argv[3]) : 4;

    if (num_threads <= 0) num_threads = 4;
    omp_set_num_threads(num_threads);

    // Discover all files
    FileList files;
    init_file_list(&files);
    discover_files(folder, &files);

    if (files.size == 0) {
        printf("No files found in: %s\n", folder);
        return 0;
    }

    // Parallel search using OpenMP
    MatchList global_matches;
    init_match_list(&global_matches);
    int total_matches = 0;

#pragma omp parallel
    {
        MatchList local_matches;
        init_match_list(&local_matches);

        // Each thread searches its assigned files
#pragma omp for schedule(dynamic)
        for (int i = 0; i < files.size; i++) {
            search_file(files.items[i], keyword, &local_matches);
        }

        // Merge thread results into global
#pragma omp critical
        {
            merge_matches(&global_matches, &local_matches);
            total_matches += local_matches.size;
        }

        free_match_list(&local_matches);
    }

    // Sort and display results
    qsort(global_matches.items, global_matches.size, sizeof(Match), compare_matches);

    printf("Keyword \"%s\" found:\n", keyword);
    int files_with_matches = 0;
    char last_file[4096] = "";

    for (int i = 0; i < global_matches.size; i++) {
        if (strcmp(global_matches.items[i].file, last_file) != 0) {
            files_with_matches++;
            strcpy(last_file, global_matches.items[i].file);
        }
        printf("%s line %d\n", global_matches.items[i].file, global_matches.items[i].line);
    }

    // Report
    printf("\nFinal Report\n");
    printf("------------\n");
    printf("Total files scanned: %d\n", files.size);
    printf("Files with matches : %d\n", files_with_matches);
    printf("Total matches      : %d\n", global_matches.size);
    printf("OpenMP threads used: %d\n", omp_get_max_threads());

    free_match_list(&global_matches);
    free_file_list(&files);
    return 0;
}
