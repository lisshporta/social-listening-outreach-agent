<?php

use App\Http\Controllers\Api\V1\SearchController;
use Illuminate\Support\Facades\Route;

Route::post('/searches', [SearchController::class, 'store'])->name('api.v1.searches.store');
Route::get('/searches', [SearchController::class, 'index'])->name('api.v1.searches.index');
Route::post('/searches/{search}/pages', [SearchController::class, 'storeNextPage'])->name('api.v1.searches.pages.store');
Route::get('/searches/{search}/results', [SearchController::class, 'showResults'])->name('api.v1.searches.results');
Route::post('/searches/{search}/results/{searchResult}/draft', [SearchController::class, 'generateDraft'])->name('api.v1.searches.results.draft.generate');
Route::patch('/searches/{search}/results/{searchResult}/draft', [SearchController::class, 'updateDraft'])->name('api.v1.searches.results.draft.update');
