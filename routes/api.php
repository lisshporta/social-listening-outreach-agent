<?php

use App\Http\Controllers\Api\V1\SearchController;
use Illuminate\Support\Facades\Route;

Route::post('/searches', [SearchController::class, 'store'])->middleware('throttle:searches')->name('api.v1.searches.store');
Route::get('/searches', [SearchController::class, 'index'])->name('api.v1.searches.index');
Route::get('/searches/{search}/results', [SearchController::class, 'showResults'])->name('api.v1.searches.results');
Route::patch('/searches/{search}/results/{searchResult}/draft', [SearchController::class, 'updateDraft'])->name('api.v1.searches.results.draft.update');
